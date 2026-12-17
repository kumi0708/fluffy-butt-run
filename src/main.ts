if (import.meta.env.MODE === "native") {
  import("./app");
} else {
  if (location.search.includes("debug=1")) import("./lab");
  else import("./app");
  if (import.meta.env.PROD && "serviceWorker" in navigator)
    navigator.serviceWorker.register("./sw.js").catch(console.warn);
}
