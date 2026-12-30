# Quickstep

Independent practice for the Epic Systems Sphinx skills assessment. All questions and fictional language rules are original. The timing, difficulty and scoring are practice choices. This app does not estimate an official score.

## Practice the same reasoning

After answering, tap **Give me another like this** to practice the same pattern and difficulty with new inputs. Keep tapping after each answer for more examples. **Back to round** returns to the original question. You can also start extra practice from a reviewed answer and return to your results.

Extra attempts earn XP and count toward your learning history. The original round score stays separate. In timed modes the round clock keeps running. If it expires, finish the example at your own pace and use **Back to results**.

## Start on iPhone

For a local preview on a Mac, double-click the companion **Start Quickstep.command** launcher, if supplied. Keep Terminal open and open the printed URL in Safari on the same trusted Wi-Fi network. This serves the static app files to devices on that network. Control-C stops it. A firewall or guest network may prevent access.

For development, run the following inside the folder containing index.html and keep that terminal open.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [the local site](http://127.0.0.1:8080/) in a browser. JavaScript modules require a web server. Opening index.html directly from Files or Finder won't work.

## Deploy to GitHub Pages

1. Unzip the site. Create a new empty repository on GitHub. Use a public repository for free Pages hosting if you are comfortable sharing the app source. Only the publisher needs a GitHub account.
2. Upload the **contents** of the site folder at the root of the main branch. Keep index.html, app.webmanifest, sw.js, the scripts, vendor directory, CSS, icons, illustration, font and license together. No build step is needed.
3. In the repository, go to **Settings → Pages → Deploy from a branch**. Select **main** and **/(root)** and save. Open the published HTTPS address once deployment finishes.
4. In iPhone Safari, tap **Share → Add to Home Screen**. Enable **Open as Web App** if offered. Launch the icon online once so the service worker can save all assets. Close the app, enable airplane mode and reopen it to check the offline cache.
5. When changing assets, increment the version in sw.js before deploying. Quickstep checks for releases on launch, when returning to the app or reconnecting, and every 15 minutes while visible. A release activates after all offline files download. Open sessions refresh automatically on the practice home screen, once the round, results and dialogs are closed. Updates replace only the app cache and leave local progress intact.

All paths are relative so a project subdirectory works. Plain HTTP on a Wi-Fi IP is for online preview. Offline installation requires HTTPS or a localhost development origin.

## Practice

- Use **Adaptive** to switch to a single topic for Guided, Recognition or Mixed. Return it to Adaptive for automatic selection.
- **Guided** checks a given value where relevant, the first method and individual calculations. A fully correct question earns 10 XP. A missed reading, method or calculation counts as comprehension, conceptual or arithmetic respectively. A question can have several error types. Isolated numerical misses on word problems and code stay unknown. These labels describe the step missed, not a diagnosis.
- **Recognition** asks only for a first move. **Mixed** has no topic labels or hints. Recent errors, slower answers and low confidence increase selection weight. Extra weighting favors relative speed, sets, arithmetic and inverse proportions. Weighted averages occur less often. Programming has its own track.
- **Arithmetic** gives immediate feedback. The **arithmetic sprint** saves explanations for the end. Use a fraction such as 1/3 for repeating decimals. For fields showing a unit, enter only the number.
- **Assessment** alternates five numeric entries with five multiple-choice questions. Choose a timed round (15 minutes with extra time or 10 without) or untimed. Review answers at the end. Timers continue while the app is in the background.
- **Fictional programming** builds from operators to chaining, branching, loops and lists. Continue advances levels after correct answers. Choose an unlocked level for focused drills.
- In Settings, change round length or enable optional confidence ratings. Rate before submitting. Tapping a choice submits it.
- **Progress** shows recent accuracy, mean response times, mastery, records, errors and confidence. Mastery needs at least six attempts, at most one miss in the latest eight and three independent successes in that window. Adaptive Mixed prioritizes mastered topics after 15 other questions.

## Sync between devices

Open [Quickstep](https://dom-martinelli.github.io/quickstep/) once online on each device to get the latest offline assets. If Sync is missing, close all open Quickstep tabs and app windows and launch again online. Keep using the same installation on each device.

1. Open **Progress → Sync** on both devices. You can also enter from Settings.
2. Choose **Show QR code** on one and **Scan QR code** in Quickstep on the other. Allow camera access. Codes carry private data directly, so a standard Camera app won't open them. No camera frames leave the device.
3. If codes cycle, scan until the preview appears. You can pause or advance manually and read a saved QR image instead of using the camera.
4. Check the new answer and XP totals and choose **Merge progress**. If the receiver had its own answers, reverse the roles and send the newly merged copy back. Repeat whenever you want to sync.
5. For larger histories, choose **Share file or AirDrop**. If direct file sharing is unavailable, use **Save backup file** and share the downloaded JSON via AirDrop from Files or Finder. On the receiving device save it, choose **Import backup file**, review, merge and send back if needed.

This is manual and works offline after setup. Codes and backups are unencrypted. Share only with your own devices. Their checksum detects accidental corruption, not who sent the data. Backups contain completed answer statistics, error types, confidence, dates, timing, XP, programming level and records. Active rounds and preferences stay local. The scanner needs HTTPS or localhost and a current browser with compression streams.

Each installation assigns its answers a random source ID and increasing sequence numbers. Each merge combines unique attempts and keeps the most recent 3,000 details. Lifetime XP comes from per-source totals, so repeated or stale imports cannot credit old answers again. Practice days are combined and best scores and unlocks are preserved. Pre-sync history only recorded dates. The upgrade preserves order within each old history, using a deterministic ID for identical copies. Separate pre-sync histories with different contents are treated as independent. Clearing progress on one device leaves other devices and backups intact.

## Storage and tests

Progress, settings and the active round are stored in localStorage under quickstep-1. The latest 3,000 results feed statistics. Day streaks, XP and personal records persist separately. Clearing site data or resetting progress erases the saved data. Browsers, home-screen installations and different addresses can have separate histories. Choose a stable URL and installation before building a long-term record. Nothing is uploaded.

Run the following with Node.js 22 or newer inside this directory. No dependency installation is needed.

```sh
node --test
```

Tests reconstruct answers from the displayed questions, check uniqueness and equivalent fractions, exercise the programming interpreter and verify mastery and review scheduling.

The offline QR bundle in vendor/qr.js contains qrcode 1.5.4, dijkstrajs and jsQR 1.4.0. See vendor/licenses.txt for their licenses.

The locally bundled Plus Jakarta Sans font is distributed under the SIL Open Font License in font-license.txt.

## Expanded practice

These exercises are original general aptitude simulations. They are not verified proprietary Epic questions.

Choose **Foundation**, **Standard** or **Advanced** on Practice. Guided and Numeric only use math. Recognition and speed drills retain the original short calculations. Mixed uses the selected topic, or Adaptive to combine math and reasoning. Assessment draws five math and five reasoning questions and includes time spent reading feedback when timed. Verbal & logic runs for 7 minutes 30 seconds with extra time or 5 minutes without. The arithmetic sprint and Rapid fire run for 3 minutes with extra time or 2 minutes without. Rapid fire shuffles 3 short word problems, 2 odd-one-out choices, 3 calculations, 1 numerical sequence and 1 matching question. This mix is a practice design. Skip moves a question to the end and keeps its draft and notes. The clock runs continuously. After 10 answers or timeout, review all 10 questions, including any left unanswered. Only submitted answers affect learning history. Challenge uses advanced reasoning without a clock. Fictional programming unlocks nine lessons.

**Review mistakes** reconstructs recent misses from saved generation seeds. A successful retry clears that item. For questions saved before this version, only the topic and sometimes the variant are available, so practice uses a related replacement. Guided errors describe which step failed. A direct contradiction of an individual clue is tracked separately. Other wrong final answers are unknown.

**Scratchpad** opens a notes field, a 4 by 3 table and a drawing area. Notes remain local during the question. Progress compares accuracy and time with and without actual editing or drawing. Transfers include the usage flag and replay metadata but exclude the notes, table and drawings. Update both devices before exchanging new backups. Old backups remain readable.

The reasoning bank checks truth assignments and enumerates permutations for deduction and placement puzzles. Visual patterns are rendered locally as SVG. Algorithm construction uses line ordering. Run the automated tests with Node as described above.

## Rapid fire records

Open **Progress → Rapid fire** for dated scores and finish times. The 3-minute and 2-minute clocks have separate records. Highest score wins, with faster completion breaking ties. Fastest finish tracks the shortest time to answer all ten at any score. The round clock includes skips and time away. A timeout counts toward score history with no finish time. Quitting early keeps submitted answers but adds no round.

Quickstep keeps the most recent 3,000 rounds plus older personal bests and fastest finishes. Round records merge by installation and start time in QR and file backups. Older backups without rounds still work. A saved result from the previous ten-question release can be recovered if the necessary timing information is available.

## Pace and goals

**Settings → 1.5× extra time** defaults to on for each device. Changes apply to new rounds. Two-minute and three-minute sprint records sync separately. Your time preference stays local.

Quickstep tracks response time in the background. Your time and suggested target appear after you answer. Timed rounds still show the overall clock. Initial targets are practice estimates. After three correct comparable answers the goal follows the mean of up to ten correct times, with a 5% stretch after a clean recent run. Times are compared by topic, difficulty and format. Older attempts without a difficulty are treated as Standard. The goal stays within a topic range even when the round clock runs low. With extra time, Standard relative speed starts at 120 seconds and stops decreasing at 90. Advanced multi-step math starts at 240 seconds and stops at 150. Guided practice adds 65%. A target is a suggestion and never ends a question.

Only correct answers set speed records. Mistake retries are excluded from the speed baseline and records. Switching apps pauses untimed question timing. Timed rounds continue. Progress includes seven days of correct answers and best topic times across formats. Pace comparisons and activity use the latest 3,000 attempts. Change the daily correct-answer goal in Settings. This preference stays on the device.

## Visual walkthroughs

Choose **Show me visually** after answering. Guided mode reveals the complete walkthrough after the final step. During sprints the button appears with the preceding answer and remains available in the end-of-round review. Timed clocks continue while viewing a walkthrough. Use Next, Back or the slider to explore the steps. The [courier example](https://dom-martinelli.github.io/quickstep/#courier) opens directly without recording an attempt. Its stop is placed partway through the drive for illustration.
