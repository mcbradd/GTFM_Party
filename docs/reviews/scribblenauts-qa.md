# What the original Scribblenauts team tested

For GTFM_Party, the maker and five rivals need to recognize the same item and anticipate its effect on a shared race. The strongest historical precedent is a rapid check across the entire catalog alongside deeper investigation of specific behaviors.

## Direct evidence from the 2009 Nintendo DS game

**The team could cycle through the entire library.** [5th Cell's development notes in Game Informer](https://gameinformer.com/b/news/archive/2009/10/05/news/scribblenautstidbits) describe a tool that rapidly spawned and deleted every object to catch crashes during creation. The same account describes pre-release failures involving two rabbits multiplying indefinitely and two Santas exchanging presents until the game crashed. It does not say the tool discovered those failures. A single instance could pass while a pair failed.

**The team checked objects and tuned exceptions.** [Creative director Jeremiah Slaczka](https://www.gamedeveloper.com/design/fountain-of-scribbles-5th-cell-s-jeremiah-slaczka-speaks) described checking the system and each object, hand-tuning inherited defaults and accepting that arbitrary sequences of actions were infeasible to cover. In [another interview](https://nintendoworldreport.com/interview/19950/scribblenauts-interview-with-jeremiah-slaczka), he described physical properties and preferences in the team's Objectnaut tool.

**The asset pipeline reduced variation.** [Executive producer Joseph Tringali's postmortem on Objectnaut and art direction](https://media.gdcvault.com/GD_Mag_Archives/GDM_November_2009.pdf#page=27) describes shared skeletal animations, custom work for unusual creatures, a 24-color palette and automated art conversion. Designers could filter interactions by family, individual or exclusion, using triggers and roughly 40 core properties. Those are production controls. Two objects could follow the same art rules yet be difficult to distinguish.

**Some errors survived.** [Tringali's sections on homonyms and bugs](https://media.gdcvault.com/GD_Mag_Archives/GDM_November_2009.pdf#page=29) describe a late review of localized word lists after distinct objects acquired identical names. He reports over 5,000 bugs in the tracker and a short interval between beta and release candidate. Players still discovered an exploit involving handcuffs and appliances, and a fairy godmother interacting with a basilisk could generate enough roses to overwhelm the game. The bug count gives no coverage percentage.

## Later recollection and its limits

[Object designer Liz England's 2017 account as reproduced by Kotaku](https://kotaku.com/the-secret-behind-scribblenauts-making-objects-by-hand-1796262472) explains why inheritance needed so much individual work. A default diet let a vegetarian eat hamburgers. England also recalled a tester repeatedly reopening a report about a mongoose failing to defeat a cobra. Strengthening the mongoose generally risked disrupting other encounters. Her recollection spans multiple games, so the latter anecdote illustrates QA reasoning without establishing which build received that report. The account of sorting adjectives concerns the sequel.

## What GTFM_Party can borrow

These are proposed adaptations. The accounts above do not establish automated word-to-image scoring, a blind recognition study, exhaustive pair testing or a published checklist for every sprite.

- Cycle through every implemented item unattended. Track creation, visible rendering and cleanup separately. Retain the requested word, resolved sense and actual game frame so a wrong lookup can be distinguished from confusing art.
- Test both the family rule and its exceptions. For a supposedly missing special interaction, compare the target with a nearby case where the effect should stay absent. A broad increase in power could fix one example while breaking several others.
- Include two copies of the same item and repeated triggers. Check that effects terminate and that simultaneous contact preserves each racer's credit under the game's rules. Confirm shared outcomes in the published six-player match. Historical single-player evidence cannot verify those outcomes.
