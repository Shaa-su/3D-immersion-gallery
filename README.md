# 3D Immersion Gallery

[**Explore the gallery**](https://3-d-immersion-gallery.vercel.app/) · [My portfolio](https://www.thedon.dev/)

I turned five of my web and Android projects into objects on a desk overlooking a rainy city. Pick up the phone to explore HoloStream, or open the journal to see how I built a private space for daily entries. The sleeping dog under the desk is modeled after my own.

[![A lamp lights a desk with two monitors, five interactive objects, and a black-and-white dog asleep underneath.](docs/gallery.webp)](https://3-d-immersion-gallery.vercel.app/)

## Explore the desk

Click or tap an object to bring it into focus. The project panel explains what I built, lists the technologies, and links to the source when available. You can also use the bottom toolbar with **Tab** and **Enter**. Press **Esc** to return to the desk.

| Object | Project | What it does |
| --- | --- | --- |
| Journal | [Shaasu Journal](https://github.com/Shaa-su/Shaasu-Journal) | Tracks moods, goals, and private entries on Android with encrypted backups. |
| Phone | [HoloStream](https://github.com/Shaa-su/HoloStream) | Finds Hololive members by name or generation and opens live streams on YouTube. |
| Tooth | [DentalKey](https://github.com/Shaa-su/DentalKey) | Lets patients book dental appointments and receive email confirmations. |
| Watch | [RolexNiMossing](https://github.com/Shaa-su/RolexniMossingv2) | Lets shoppers browse a demo watch store, filter products, and manage a cart. |
| House | ArchitecturaLink *(in progress)* | Helps architects share 3D models and chat with clients. |

Switch the desk lamp on or off, turn on the rain audio, or select a monitor. The main screen opens [my GitHub profile](https://github.com/Shaa-su) and the vertical screen opens this repository.

## How it works

The gallery runs on **Next.js, React, TypeScript, and Three.js** and is deployed on Vercel.

- [Room.tsx](app/Room.tsx) builds the desk, maps clicks to 3D objects with raycasting, and moves the camera. Portrait screens get a rearranged desk so the lamp, coffee, and projects stay in view.
- [City.tsx](app/City.tsx) generates the skyline and uses shaders for lit windows and rain.
- [Dog.ts](app/Dog.ts) builds the coat, curled tail, and face from geometry. A separate group animates the rib cage so the dog can breathe while the rest of the model stays still.
- [frameLoop.ts](app/frameLoop.ts) pauses rendering in hidden tabs and targets 30 FPS on idle mobile screens. With reduced motion enabled, the scene redraws on demand.

Project descriptions and links live in [projects.json](app/projects.json). The toolbar still works when WebGL 2 is unavailable.

## Run locally

Use Node.js 20.9 or newer and pnpm 10.28.0.

```sh
git clone https://github.com/Shaa-su/3D-immersion-gallery.git
cd 3D-immersion-gallery
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The gallery runs without API keys or a database. You can explore all five projects without installing them individually.

For a production preview, stop the development server, run `pnpm build`, then run `pnpm start`.
