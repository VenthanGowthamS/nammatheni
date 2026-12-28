# Namma Theni (நம்ம தேனி)

A 3D riding game in the browser, set around Theni, Vaigai Dam, the Bodimettu ghat, Munnar, Veerapandi, Suruli Falls and Mullai Periyar.

Ride a cycle, bike, Bajaj Chetak, Ambassador, Maruti 800, Indica, Innova, jeep, auto, share auto, horse cart, Tata van, mini bus, town bus, lorry or tractor. Stop any vehicle on the road and drive it, pick up passengers, walk around, dive, swim and pedal a boat.

## Run it

It is a plain static site with no build step. Serve this folder with any web server, for example:

    python -m http.server 8000

Then open http://localhost:8000. Opening `index.html` by double-click does not work, because browsers block the map files that way.

## Host it

Any static host works. Point it at the top folder of this repository, with no build command. On GitHub Pages: Settings, Pages, Deploy from a branch, `main`, `/ (root)`.

## Player count and visitor stats

The first page shows how many people have played, at the top right. A private page at `/stats` shows visitors by country, by place, by the link they came from, by day and by device.

How it counts: the first time someone opens the game, `js/visit.js` makes a random id (like the Pannaipuram app) and keeps it in that browser. It sends the id and the link they came from; when they start their first ride it sends "play". The counts are kept in three `nt_` tables in the Pannaipuram Supabase project (`supabase/nammatheni_visitors.sql`), reached only through `nt_` functions. No name, contact, IP address or exact location is kept.

Place: on Cloudflare Pages, `functions/api/hit.js` adds the country, state and city Cloudflare sees for the connection. On a host without Pages Functions (another host, or a drag-and-drop upload), the page saves straight to Supabase with only the browser's time zone, so the count still works but places are rougher.

To tell groups apart, share links with a tag, for example `https://nammatheni.pages.dev/?src=theni-friends`. Without a tag the page uses the site that sent them, or "direct" (WhatsApp usually sends nothing).

The first time you open `/stats`, choose a stats key; after that only that key opens it. On `/stats`, press "Leave this device out" on each of your own phones and computers, so your own plays are not counted.

## Keys

| Key | Action |
|---|---|
| W A S D | Ride, walk or swim |
| Shift | Go faster or run |
| Space | Brake, jump or dive |
| E | Get off or on. On foot, stop and drive any vehicle |
| P / O | Pick up people / let everyone off |
| B / R | Back to where you jumped from / back to your ride |
| C / V / G / M | Change ride / view / area / map |
| T | Auto ride along the route |
| F | Sit in a bus as a passenger |

## Credits

Streets, rivers and buildings: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the ODbL. Hills: Terrain Tiles. 3D: [three.js](https://threejs.org). Most houses, the shops, the schools and the bus routes are imagined, and the landmarks are simplified.
