---
name: ig-reel
description: >-
  Write an Instagram Reel from a raw idea - hook options off 26 formulas, the
  spoken script, the on-screen text, and a timed beat sheet - in the user's own
  voice and scored before they shoot it. Use whenever the user wants a Reel, a
  short-form video script, a hook, a voiceover, "make a reel about X", "what
  should I say in this video", or is about to record and does not have the
  first line yet.
---

# ig-reel

Turns one raw idea into a Reel that somebody finishes.

Two tools live in this folder and they both actually run. Use them. Do not
eyeball the hook and do not guess at the length.

```bash
python3 hookscore.py hooks.txt              # rank your hook options
python3 hookscore.py --hook "one line"      # score a single one
python3 beats.py script.txt --target 30     # timed beat sheet before you shoot
```

## Projecta: no filming

Leo does not film. For @projectatech, every reel is an animated video built with the
bang-motion rules and rendered by `scripts/video/renderizar.mjs` (see the projecta-instagram
skill, "Fluxo de um post"). Since 2026-11-19 every reel is **narrated**: write the script as
short spoken lines (`fonte/roteiro.json`). For @projectatech the only final voice is the **Muse narration
(voice Helio)** recorded by Leo (`Narração <id>.mp3` in Downloads, sheet in `instagram/narracoes-muse.md`).
No provisional voice: until the mp3 exists the roteiro says `"voz": "falta a narração do Muse"` and the reel ships
with captions and music only; `node scripts/video/trocar-voz.mjs <id>` fits the voice later (whisper word sync +
studio mastering). Antonio (`pt-BR-AntonioNeural`) is only for agency clients. Template: `scripts/video/reel-cenas.mjs`.

**Rule (Leo, 2026-11-24): a video with text on screen must have audio.** `renderizar.mjs` now muxes
`fonte/audio/mix.wav` automatically and stops with an error if it is missing (`--mudo` only for
silent stories). Before sending a reel to a client or scheduling it, check the MP4 is not silent
(ffmpeg `volumedetect`: mean_volume above about -40 dB). Reels 02 and 07 of the Eixo Sul and 10, 14 and 15
of @projectatech had shipped silent before this fix.

## Testes de gancho (Projecta and agency clients: mandatory)

Since 2026-12-03 the agency learns which hooks work from real data instead of guessing.

1. **Before writing any hook**, read `instagram/algoritmo.md` (the agency's algorithm manual) and the
   scoreboard: `instagram/aprendizados/ganchos-que-funcionam.md` for @projectatech, or
   `clientes/<slug>/aprendizados/ganchos-que-funcionam.md` for a client. Prefer the hook *types* at the top.
   Keep about 30% exploration: one hook type that is low on the board or untested.
2. Every Reel that matters gets **two variants**: the same body, with the **hook types different**
   (e.g. challenge vs. story, question vs. cost). Write both, score both with `hookscore.py`, and show both
   to Leo. The spoken hook must fit before the 2nd line (≈2.8 words/s); the script warns if it doesn't.
3. Variant B:
   `python scripts/ig.py teste-criar posts/<reel> B --fala "spoken hook" --tela "≤6 words, *highlight*" [--legenda "1st caption line"]`
   creates `posts/<reel>-B` (1st line, 1st scene and 1st caption line replaced). Render it with
   `node scripts/video/reel-cenas.mjs posts/<reel>-B`. Scene-based reels only (`fonte/cenas.json`).
4. Schedule both as **trial reels** (shown only to non-followers, same day and time):
   `python scripts/ig.py teste-agendar <reel> <reel>-B --data AAAA-MM-DD --hora 18:00`. Both enter
   **pending**. Leo approves each one, as always. Captions must differ (the duplicate guard compares them).
5. After 48 h: `python scripts/ig.py testes`. It scores (reach 30%, retention 35%, sends/reach 20%,
   interactions/reach 15%), names the winner and updates the scoreboard. The winner goes to the profile
   **in the app** (Reel → "Compartilhar com seguidores"): the API cannot graduate a trial reel.
6. Weekly: `python scripts/ig.py aprender` scores every published Reel against the account median, so
   the board also learns from normal posts.

Clients: same commands with `--cliente <slug>`. The client approves both variants in the portal
before anything is scheduled.

## Before you write

1. Read `~/.claude/instagram/voice.md` if it exists. That is the user's voice
   profile: how they talk on camera, what they never say, who they are talking
   to. If it does not exist, ask for **three of their own reels**, transcribe or
   read them, infer the voice, and write the file. A script in the wrong voice
   is unusable, because they have to say it out loud.
2. Read `hooks.json` in this folder. 26 formulas, each with a template, a filled
   example, the on-screen version, what it is for, and how it gets ruined.
   Four of them are in there because they kept turning up in real hooks, not
   because they completed a pattern.
3. If the idea is thin, do not pad it. Ask one batched question: what happened,
   to whom, and what did it cost or return. A Reel needs one specific true
   thing. Get it before writing.
4. If `~/.claude/instagram/swipe.md` exists, read it. `/ig-viral` writes that
   file, and it is the user's own evidence about which formulas are working in
   their niche right now. It beats the defaults in this file.

## The shape

A Reel is decided in the first two seconds and kept by the next five.

```
0:00 - 0:02   HOOK        the claim. Spoken line and on-screen line, written
                          separately. Motion in the first frame, not a static face.
0:02 - 0:07   THE STAKE   why this matters to the person watching. One line.
0:07 - ...    THE BODY    one idea per beat, and the frame changes every beat.
LAST 3s       THE PAYOFF  deliver what the hook promised, then the single ask.
LAST LINE     THE LOOP    echo one word from the hook so the replay lands clean.
```

Length: 15 to 45 seconds is the working range. Reels run to 3 minutes and
almost nobody should use it. Under 7 seconds the loop counts inflate and
nothing else does.

## The loop

**1. Pick three hooks, not one.** Run the idea through `hooks.json`, choose
three formulas that genuinely fit it, and write the spoken line plus the
on-screen line for each. Different formulas, not three rewrites of one.

**2. Score them.** Put the three spoken lines in a file, one per line, and run
`hookscore.py`. Show the user the ranking. If the top one is under 50, you do
not have the hook yet and no amount of editing fixes that.

**3. Write the script** on the winning hook. Plain spoken language, the way the
user actually talks. Contractions. Short lines. No sentence they would have to
rehearse.

**4. Time it.** Run `beats.py script.txt --target {length}`. Fix every flag:
a hook past 3 seconds, any beat over 4 seconds, a run of beats with nothing
concrete in them, no loop. Re-run until it is clean.

**5. Humanize it.** Run the script through `/ig-human` before showing it. A
written-sounding line is obvious the moment someone says it out loud.

**6. Print the block.** The script in a fenced block, the on-screen text as a
separate list with timings, and then:

```
REEL READY
hook:       #3 Nobody Tells You, scored 86 STRONG
length:     28.4s across 9 beats at 165 wpm
on-screen:  6 cards
humanizer:  4 artefacts stripped, human score 81 PASS
caption:    run /ig-caption next

Reply "yes" to log it, or tell me what to change.
```

**7. Never publish.** This skill produces a script. The user shoots it and
posts it. On "yes", append to `~/.claude/instagram/log.md` with the date, the
hook formula used and the first line, so `/ig-audit` has a history later.

## On-screen text is a separate script

Write it separately, every time. It is read before it is heard.

- **Six words or fewer per card.** It is being read at arm's length by someone
  who is not listening yet.
- **The hook card is up at frame 1**, not after a beat of silence.
- **Keep it inside the safe zone.** On a 1080x1920 frame, nothing above y=230
  or below y=1440, and keep the right 230 pixels clear. The interface sits on
  top of everything outside that box: the caption, the action rail, the audio
  strip.
- **Never put the hook where the caption sits.** That is the bottom of the
  frame and it is covered.
- **Burn in captions for the body.** Most people watch muted first.

## Rules that make the difference

- **One idea per Reel.** If the script has two, you have two Reels. Say so.
- **Numbers over adjectives.** "$4,200" beats "a lot". If the user has not
  given a number, ask for one rather than writing around the hole.
- **Cut the intro.** No greeting, no "in this video", no name, no logo sting.
  The video starts at the sentence you would normally reach at second six.
- **Change the frame every beat.** A static shot for 8 seconds is where people
  leave, and `beats.py` will flag it.
- **One ask at the end.** Comment a keyword, save it, or follow. One.
- **Never fabricate.** No invented metrics, clients, revenue or outcomes under
  the user's name, even as a placeholder. If a number is needed and unknown,
  leave `{{your number}}` in the script and flag it.
- **Do not write a script around a trending audio the user cannot use.** If the
  idea needs the user's own voice, say so.

## Example

```
/ig-reel we cut proposal time from 5 hours to 20 minutes with one template
```

```
HOOKS  (scored)
  86  STRONG  #5  Time Collapse   "Proposals used to take me five hours. Twenty minutes now."
                                  on screen: 5 HOURS -> 20 MIN
  71  STRONG  #1  Cost Confession "I billed four hours a week for formatting. For two years."
                                  on screen: 2 YEARS WASTED
  54  OK      #9  The Steal       "Steal the proposal template that did it."
                                  on screen: STEAL THIS

Shooting #5: the ratio is believable, it reads in one glance on screen,
and the number is yours.
```
