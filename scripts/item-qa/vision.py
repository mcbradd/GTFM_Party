"""Local CLIP retrieval. The only network path is the explicit setup command."""
import hashlib
import json
import os
from pathlib import Path
import sqlite3
from importlib.metadata import version
import sys

ROOT = Path("report/item-qa")
MODEL = ROOT / "model"
REV = "6b7c523703ae26e39be4b03774966f8571c7f523"
FILES = {
    "tokenizer.json": "f7f3b7af117d467b58374797691a6438d3e6b9e9cef800dfd5dced7f697a90cd",
    "preprocessor_config.json": "6f638fb9401a6d6296feff533ee7efe657b787c49f954f82f5906b36ef2a1b1f",
    "onnx/text_model_quantized.onnx": "73baab855d406190da9faa498cfedf65f15cf309f4cc7385b7b032e6d08e5c3a",
    "onnx/vision_model_quantized.onnx": "583fd1110a514667812fee7d684952aaf82a99b959760c8d7dca7e0ab9839299",
}


def verify(setup):
    MODEL.mkdir(exist_ok=True, parents=True)
    for name, expected in FILES.items():
        path = MODEL / Path(name).name
        if path.exists() and hashlib.sha256(path.read_bytes()).hexdigest() == expected:
            continue
        if not setup:
            sys.exit(f"Missing or invalid {path}. Run npm run qa:setup once online.")
        import urllib.request
        url = f"https://huggingface.co/Xenova/clip-vit-base-patch32/resolve/{REV}/{name}"
        with urllib.request.urlopen(url, timeout=180) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest() != expected:
            sys.exit(f"Unexpected model digest for {name}")
        path.write_bytes(data)


verify("--setup" in sys.argv)
if "--setup" in sys.argv or "--verify" in sys.argv:
    sys.exit(0)

os.environ["OPENBLAS_NUM_THREADS"] = "4"
import numpy as np
import onnxruntime as ort
from PIL import Image
from tokenizers import Tokenizer

config = json.loads((MODEL / "preprocessor_config.json").read_text())
mean, std = [np.array(config["image_" + k], dtype=np.float32) for k in ("mean", "std")]
tok = Tokenizer.from_file(str(MODEL / "tokenizer.json"))
tok.enable_truncation(max_length=77)
options = ort.SessionOptions()
options.intra_op_num_threads = min(8, os.cpu_count() or 1)
db = sqlite3.connect(ROOT / "vectors.sqlite")
db.execute("create table if not exists cache (key text primary key, vector blob)")
namespace = REV + hashlib.sha256(Path(__file__).read_bytes()).hexdigest() + ort.__version__ + version("Pillow") + version("tokenizers") + np.__version__
counts = {}


def pixels(key):
    with Image.open(ROOT / "images" / (key + ".png")) as image:
        bg = Image.new("RGB", image.size, (235, 235, 235))
        bg.paste(image, mask=image.getchannel("A"))
        a = np.asarray(bg.resize((224, 224), Image.Resampling.BICUBIC), dtype=np.float32)
        return ((a / 255 - mean) / std).transpose(2, 0, 1)


def encode(mode, keys):
    prefix = namespace + mode
    values = {}
    # Quantization can depend on the other inputs in a batch.
    # Never make an unchanged sprite's decision depend on unrelated artwork.
    # Keep tokenization batched; image embeddings are independently reusable.
    batch_size = 1 if mode == "vision" else 32
    cache_keys, todo = {}, []
    for i in range(0, len(keys), batch_size):
        chunk = keys[i:i+batch_size]
        digest = hashlib.sha256(json.dumps(chunk).encode()).hexdigest()
        hits = {}
        for key in chunk:
            cache_keys[key] = prefix + digest + key
            hit = db.execute("select vector from cache where key=?", (cache_keys[key],)).fetchone()
            if hit:
                hits[key] = np.frombuffer(hit[0], dtype=np.float32)
        if len(hits) == len(chunk):
            values.update(hits)
        else:
            todo.extend(chunk)
    counts[mode] = {"cached": len(values), "new": len(todo)}
    if todo:
        session = ort.InferenceSession(str(MODEL / f"{mode}_model_quantized.onnx"),
                                       options, providers=["CPUExecutionProvider"])
        if mode == "text":
            tokens = dict(zip(todo, tok.encode_batch(["a game sprite of " + k for k in todo])))

        for start in range(0, len(todo), batch_size):
            batch = todo[start:start+batch_size]
            if mode == "text":
                ids = [tokens[k].ids for k in batch]
                size = max(map(len, ids))
                inputs = {"input_ids": np.array([x + [49407]*(size-len(x)) for x in ids], dtype=np.int64)}
            else:
                inputs = {"pixel_values": np.stack([pixels(k) for k in batch])}
            v = session.run(None, inputs)[0]
            v /= np.linalg.norm(v, axis=1, keepdims=True)
            if not np.isfinite(v).all():
                raise ValueError("Nonfinite embedding")
            for k, vec in zip(batch, v):
                values[k] = vec
                db.execute("insert or replace into cache values (?,?)", (cache_keys[k], vec.tobytes()))
            if start % 1024 == 0:
                db.commit()
                print(mode, start, len(todo), flush=True)
        db.commit()
    return np.stack([values[k] for k in keys])


rows = json.loads((ROOT / "catalog.json").read_text(encoding="utf8"))["rows"]
cases = [r for r in rows if r.get("frames", {}).get("idle", {}).get("area")]
labels, groups, views = {}, {}, {}
for r in cases:
    label = r["input"]
    group = r["useKey"] if r["kind"] != "adjective" else label
    groups[label] = group
    for text in (label, r["noun"], r.get("host")):
        if text:
            labels.setdefault(text, len(labels))
    for state in ("idle", "later"):
        key = r["frames"][state]["key"]
        if state == "idle" or key != r["frames"]["idle"]["key"]:
            views.setdefault(key, []).append((r, state))

text = encode("text", list(labels))
images = encode("vision", list(views))
db.close()
names = list(labels)
indices = {}
for idx, name in enumerate(names):
    indices.setdefault(groups.get(name, name), []).append(idx)
clusters = np.array([indices[groups.get(x, x)][0] for x in names])
# Compare unrelated controls and within-family label swaps. Hold out entire families.
controls = {"development": [], "heldOut": []}
by_family = {}
for r in cases:
    if r["kind"] == "noun" and not r["card"] and not r.get("library"):
        by_family.setdefault(r.get("family"), []).append(r)
results = {}
entries = list(views.values())
for begin in range(0, len(entries), 128):
    similarities = images[begin:begin+128] @ text.T
    for i, sims in enumerate(similarities):
        best = np.argsort(-sims)[:32]
        for r, state in entries[begin+i]:
            options = indices[groups[r["input"]]]
            a = options[int(np.argmax(sims[options]))]
            b = next((j for j in best if clusters[j] != clusters[a]), None)
            if b is None:
                b = np.argmax(np.where(clusters != clusters[a], sims, -np.inf))
            def compare(index):
                return {"score": round(float(sims[index]), 5),
                        "rank": 1+int(np.count_nonzero((sims > sims[index]) & (clusters != clusters[index])))}
            item = {**compare(a), "bestEquivalent": names[a], "rival": names[b], "margin": round(float(sims[a]-sims[b]), 5),
                    "noun": compare(labels[r["noun"]])}
            if r.get("host"):
                item["hostMargin"] = round(float(sims[a]-sims[labels[r["host"]]]), 5)
            if state == "idle" and r["kind"] == "noun" and not r["card"] and not r.get("library"):
                family = r.get("family")
                pool = by_family[family]
                for j in range(min(30, len(pool))):
                    other = pool[(r["id"] + j) % len(pool)]
                    if other["useKey"] != r["useKey"] and other["frames"]["idle"]["key"] != r["frames"]["idle"]["key"]:
                        alt = max(sims[indices[groups[other["input"]]]])
                        split = "heldOut" if hashlib.sha256(str(family).encode()).digest()[0] % 3 == 0 else "development"
                        controls[split].append(float(sims[a]-alt))
                        item["swap"] = {"label": other["input"], "margin": round(float(sims[a]-alt), 5)}
                        break
            results.setdefault(r["id"], {})[state] = item

# Use a conservative tail threshold on the development set only.
threshold = min(0, float(np.quantile(controls["development"], .01)))
metrics = {"threshold": threshold}
for split, values in controls.items():
    a = np.asarray(values)
    tp, fp = int((-a < threshold).sum()), int((a < threshold).sum())
    metrics[split] = {"pairs": len(a), "detectedSwaps": tp, "originalsFlagged": fp,
                      "precision": tp/(tp+fp) if tp+fp else None, "recall": tp/len(a) if len(a) else None}
out = {"controls": metrics, "model": "Xenova/clip-vit-base-patch32 int8", "revision": REV, "cache": counts,
       "labels": len(names), "images": len(views), "results": results}
(ROOT / "vision.json").write_text(json.dumps(out, allow_nan=False), encoding="utf8")
print(counts)
