# Namma Theni (நம்ம தேனி)

A 3D riding game in the browser, set around Theni, Vaigai Dam, the Bodimettu ghat, Munnar, Veerapandi, Suruli Falls and Mullai Periyar.

Ride a cycle, bike, Bajaj Chetak, Ambassador, Maruti 800, Indica, Innova, jeep, auto, share auto, horse cart, Tata van, Tata Ace, mini bus, Tamil Nadu government bus, Kerala bus, lorry or tractor. Stop any vehicle on the road and drive it, pick up passengers, walk around, dive, swim and pedal a boat.

## Run it

It is a plain static site with no build step. Serve this folder with any web server, for example:

    python -m http.server 8000

Then open http://localhost:8000. Opening `index.html` by double-click does not work, because browsers block the map files that way.

## Host it

Any static host works. Point it at the top folder of this repository, with no build command. On GitHub Pages: Settings, Pages, Deploy from a branch, `main`, `/ (root)`.

## Tests, before and after every release

Every bug that was fixed has a check in `tests/regression.py`: reverse, getting stuck, auto ride, falling, the phone screen, sound, music, people on the street, indicators, the handlebar, the first page, and a robot that rides through all seven areas.

    pip install playwright && playwright install chromium
    python3 tests/regression.py                                 # before a release: all must pass
    python3 tests/regression.py https://nammatheni.pages.dev    # after it: the live site

GitHub runs them on every push to `main`. A release goes out only when all pass. When a new bug is fixed, add its check here.

## Player count

The first page shows how many people have played, at the top right. The first time someone opens the game, `js/visit.js` makes a random id and keeps it in that browser; when they start their first ride it sends "play". The count is kept in one table, `nt_visitors`, in the Pannaipuram Supabase project (`supabase/nammatheni_visitors.sql`). No name, contact, place, link or IP address is kept.

On Cloudflare Pages it goes through `functions/api/hit.js`. On any other host, or if that fails, the page saves straight to Supabase.

## Feedback

Players can write to us: **Write feedback** at the bottom of the first page, **Feedback** at the top during a ride on a computer, and in the **Menu** on a phone. `js/tell.js` loads only when the form is opened. Messages go through `functions/api/feedback.js` (or straight to Supabase if that fails) into the table `nt_feedback` (`supabase/nammatheni_feedback.sql`). The web can add a message but never read one. One player can send 10 a day.

With a message go the random player id, the area, ride and spot, and the kind of phone, so a problem can be found again. A name or contact is kept only when the player writes one.

Read them in the Pannaipuram admin app: https://admin.pannaipuram.com/#/namma-theni (super admin only).

## Keys

| Key | Action |
|---|---|
| W A S D | Ride, walk or swim |
| Shift | Go faster or run |
| Space | Brake, jump or dive |
| E | Get off or on. On foot, stop and drive any vehicle |
| P / O | Pick up people / let everyone off |
| B / R | Back to where you jumped from / back to your ride |
| C / V / G / M | Change ride / view (behind, rider, drone, roadside) / area / map |
| N / Y / U | Change the weather / change or stop the music / hide the controls |
| T | Auto ride along the route |
| F | Sit in a bus as a passenger |

## Credits

**Fan project built by [Venthan Gowtham](https://github.com/VenthanGowthamS)**

Made with Claude, OpenStreetMap, Three.js and ElevenLabs.

| What | Who |
|---|---|
| Idea, places and direction | [Venthan Gowtham](https://github.com/VenthanGowthamS) |
| Code help | Claude, by Anthropic |
| Bus conductor voice | [ElevenLabs](https://elevenlabs.io), voice "Suri" |
| "Dishyum!" and the wall crash | [ElevenLabs](https://elevenlabs.io), voice "Sandy" and sound effects |
| Bus stand, tea and parotta calls | [ElevenLabs](https://elevenlabs.io), voice "Sandy" |
| Flower and fruit sellers, tea and cardamom pickers | [ElevenLabs](https://elevenlabs.io), voice "Mangai" |
| Waiter in the parotta shops | [ElevenLabs](https://elevenlabs.io), voices "Suri" and "Sandy" |
| Boatman on the lake | [ElevenLabs](https://elevenlabs.io), voice "Hari Pravin" |
| Railway announcement | [ElevenLabs](https://elevenlabs.io), voice "Vanishree" |
| Vegetable, tender coconut and kulfi sellers | [ElevenLabs](https://elevenlabs.io), voices "Yazhini", "Sandy" and "Rajan" |
| Waterfalls, lake, elephants, tea hills, crowds, claps and pouring | [ElevenLabs](https://elevenlabs.io) sound effects |
| Kothu parotta beat and bus stand | [ElevenLabs](https://elevenlabs.io) sound effects; the beat is arranged from recorded strokes |
| Music: "Naraina", "Vadodora", "Jalandhar" | [Kevin MacLeod](https://incompetech.com), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), re-encoded |
| Roads and places | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) |
| 3D drawing | [three.js](https://threejs.org) |
| Player's idea | The bus that goes over the edge at Bodimettu. Thank you! |
| Inspired by | [HYD Overdrive](https://hydoverdrive.in) by Gadiyaram Satya Srivatsav, and [Pune Metro](https://metro-sim.unmesh.dev) |

Streets, rivers and buildings: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the ODbL. Hills: Terrain Tiles. 3D: [three.js](https://threejs.org). Most houses, the shops, the schools and the bus routes are imagined, and the landmarks are simplified.
