// Edit this file and refresh index.html. Local media paths are relative to index.html.
window.ROOM = {
  name: "Huy Hoang", title: "Game Developer", location: "Saigon, Vietnam",
  bio: "I build games for web and mobile. I love designing worlds, tuning gameplay and bringing characters to life.",
  email: "", // e.g. "hello@yourdomain.com". Empty = share / copy / save draft only.
  cv: "", // e.g. "media/cv.pdf". Empty = printable project profile.
  videos: {pc:"", arcade:""}, // e.g. "media/pc.mp4", "media/arcade.mp4"
  tracks: [
    {name:"Rain on the Window",artist:"Room Sessions",src:"media/track-1.mp3"},
    {name:"Last Train Home",artist:"Room Sessions",src:"media/track-2.mp3"},
    {name:"After Midnight",artist:"Room Sessions",src:"media/track-3.mp3"}
  ],
  games: [
    {art:"racing",name:"Adrenaline Racing",genre:"3D Racing",description:"Build a garage, tune your car and challenge rival drivers in head-to-head races.",stack:["React Native","Django","3D"],video:"",url:""},
    {art:"kala",name:"Holy Sword of Kala",genre:"Match-3 Adventure",description:"A seal breaks after a thousand years. Gather a team of warriors, match elemental stones and reclaim the five holy swords.",stack:["2D","Match-3","World design"],video:"",url:""},
    {art:"sky",name:"Sky Hunters",genre:"Flight Action",description:"Fly across mountain valleys and hunt giant creatures in an open sky. Time each missile between sweeping turns.",stack:["Three.js","WebGL","Flight controls"],video:"",url:""},
    {art:"empire",name:"Billionaire Empire",genre:"Business Simulation",description:"Start in a small town and build a network of shops, farms and factories across the ten regions of Kala.",stack:["Economy","Simulation","NPCs"],video:"",url:""}
  ],
  // Sample skill groups. Each item is [name, note, optional zero-based project index].
  skills: [
    ["engines","Game Engines",[
      ["Three.js","Building 3D environments and flight controls for the browser.",2],
      ["Unity","Scenes, prefabs and game objects."],
      ["Canvas","Sprite animation, hit testing and interactive menus in this portfolio."]]],
    ["web","Web",[
      ["HTML","Responsive pages with keyboard navigation."],["CSS","Layouts that adapt to portrait and landscape."],["JavaScript","Animation timing, media and game logic."],["React Native","Cross-platform interfaces for racing and progression.",0]]],
    ["backend","Backend",[
      ["Node.js","Server-side simulation and game APIs."],["MongoDB","Persistent player and world data."],["Django","Player accounts and racing services.",0]]],
    ["ai","AI",[
      ["ChatGPT","Exploring game concepts and refining designs."],["Codex","Implementing and testing interactions."],["Tripo","Prototyping 3D character assets."]]],
    ["design","Art & Design",[
      ["Pixel Art","Rooms, game interfaces and animated sprites."],["Game UI","Card layouts and battle menus.",1],["World design","Designing a journey across the lands of Kala.",1]]],
    ["tools","Dev Tools",[
      ["Git","Version control."],["Railway","Deploying game services."],["Netlify","Publishing browser clients."]]]
  ]
}
