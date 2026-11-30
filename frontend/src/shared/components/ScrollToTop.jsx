import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Resets the viewport after client-side navigation.
 * If a route contains a hash (for example /#how-it-works),
 * scrolls to that section after the new page has rendered.
 */
export default function ScrollToTop() {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = decodeURIComponent(hash.slice(1));

      requestAnimationFrame(() => {
        document.getElementById(targetId)?.scrollIntoView({
          behavior: "auto",
          block: "start",
        });
      });

      return;
    }

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "auto",
    });
  }, [pathname, hash, key]);

  return null;
}
