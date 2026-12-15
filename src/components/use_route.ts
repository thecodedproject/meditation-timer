import { useEffect, useState } from "react"

// The screens are picked by the part of the address after the #, which works on a
// static host with no server to route anything:
//   #/          the timer
//   #/history   meditation over the weeks
export type Route =
  | { screen: "timer" }
  | { screen: "history" }

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(p => p != "")
  return parts[0] == "history" ? { screen: "history" } : { screen: "timer" }
}

export function routeHash(route: Route): string {
  return route.screen == "history" ? "#/history" : "#/"
}

export function go(route: Route) {
  window.location.hash = routeHash(route)
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash))
  useEffect(() => {
    const onChange = () => {
      setRoute(parseRoute(window.location.hash))
      window.scrollTo(0, 0)
    }
    window.addEventListener("hashchange", onChange)
    return () => window.removeEventListener("hashchange", onChange)
  }, [])
  return route
}
