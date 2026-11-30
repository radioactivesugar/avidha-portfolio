document.addEventListener("DOMContentLoaded", () => {
  // 1. Smooth Fade-In on Page Load
  gsap.to("body", { opacity: 1, duration: 0.6, ease: "power2.out" });

  // 1b. Image Reveal: a mask wipes from the top edge down to full height
  const revealImages = Array.from(document.querySelectorAll("main img")).filter(
    (img) => !img.closest(".carousel-slide"),
  );
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (revealImages.length > 0 && !reduceMotion) {
    gsap.set(revealImages, { clipPath: "inset(0% 0% 100% 0%)" });

    // Reveal each image as it enters the viewport (above-the-fold ones reveal on load)
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => entry.target);
        if (visible.length === 0) return;

        visible.forEach((img) => observer.unobserve(img));
        gsap.to(visible, {
          clipPath: "inset(0% 0% 0% 0%)",
          duration: 1.1,
          ease: "power3.inOut",
          stagger: 0.15,
          delay: 0.2,
          clearProps: "clipPath",
        });
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    revealImages.forEach((img) => observer.observe(img));
  }

  // 2. Intercept Click Events for Page Fade-Out Transition
  const links = document.querySelectorAll(".transition-trigger");
  links.forEach((link) => {
    link.addEventListener("click", (e) => {
      const targetUrl = link.getAttribute("href");

      // STRICT CHECK: Skip interception if the target is empty, a hash link, or an internal filter
      if (!targetUrl || targetUrl === "#" || targetUrl.startsWith("#")) {
        return;
      }

      e.preventDefault();

      gsap.to("body", {
        opacity: 0,
        duration: 0.4,
        ease: "power2.inOut",
        onComplete: () => {
          window.location.href = targetUrl;
        },
      });
    });
  });

  // 3. Hero Carousel Auto-rotation (Runs only if hero element exists)
  const slides = document.querySelectorAll(".carousel-slide");
  if (slides.length > 0) {
    let currentSlideIndex = 0;

    setInterval(() => {
      slides[currentSlideIndex].classList.remove("active");
      currentSlideIndex = (currentSlideIndex + 1) % slides.length;
      slides[currentSlideIndex].classList.add("active");
    }, 5000); // Transitions slide image every 5 seconds
  }
});

// 4. bfcache Fix — restores fade-in when user navigates back/forward
window.addEventListener("pageshow", (e) => {
  if (e.persisted) {
    gsap.to("body", { opacity: 1, duration: 0.6, ease: "power2.out" });
  }
});

// 5. Animated Internal Project Filtering Engine
const filterItems = document.querySelectorAll("#category-filters li");
const projectItems = document.querySelectorAll(".stream-item");

function applyProjectFilterAnimated(category) {
  // 1. Fade out all currently visible items
  gsap.to(".stream-item", {
    opacity: 0,
    y: 15, // Subtle downward slide out
    duration: 0.25,
    ease: "power2.in",
    onComplete: () => {
      // 2. Once fade-out completes, toggle layout display properties
      projectItems.forEach((item) => {
        if (item.getAttribute("data-category") === category) {
          item.style.display = "block";
        } else {
          item.style.display = "none";
        }
      });

      // 3. Fade in the targeted category items cleanly
      gsap.fromTo(
        `[data-category="${category}"]`,
        { opacity: 0, y: -15 }, // Start slightly higher up
        { opacity: 1, y: 0, duration: 0.4, ease: "power2.out", stagger: 0.1 }, // Stagger creates a cascading entrance
      );
    },
  });
}

// Initialize layout seamlessly with the default active filter ('documentary')
const initialActive = document.querySelector("#category-filters li.active");
if (initialActive) {
  const defaultCategory = initialActive.getAttribute("data-filter");
  // Set initial structural display state without triggering an entrance animation on page load
  projectItems.forEach((item) => {
    if (item.getAttribute("data-category") === defaultCategory) {
      item.style.display = "block";
      gsap.set(item, { opacity: 1, y: 0 });
    } else {
      item.style.display = "none";
      gsap.set(item, { opacity: 0, y: 15 });
    }
  });
}

// Add click event listeners to filter selectors
filterItems.forEach((filterLi) => {
  filterLi.addEventListener("click", (e) => {
    e.preventDefault();

    // Guard clause: Do nothing if clicking the already active filter
    if (filterLi.classList.contains("active")) return;

    // Toggle active classes on the sidebar links
    filterItems.forEach((li) => li.classList.remove("active"));
    filterLi.classList.add("active");

    // Run animated visibility shift based on selection
    const targetedCategory = filterLi.getAttribute("data-filter");
    applyProjectFilterAnimated(targetedCategory);
  });
});

// 6. Photography Lightbox
(() => {
  const lightbox = document.querySelector(".lightbox");
  if (!lightbox) return;
  const items = Array.from(document.querySelectorAll(".gallery-item img"));
  const big = lightbox.querySelector(".lightbox-img");
  let index = 0;

  const show = (i) => {
    index = (i + items.length) % items.length;
    big.src = items[index].src;
    big.alt = items[index].alt;
  };
  const open = (i) => {
    show(i);
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
  };
  const close = () => {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
  };

  items.forEach((img, i) =>
    img.parentElement.addEventListener("click", () => open(i)),
  );
  lightbox.querySelector(".lightbox-close").addEventListener("click", close);
  lightbox.querySelector(".lightbox-prev").addEventListener("click", (e) => {
    e.stopPropagation();
    show(index - 1);
  });
  lightbox.querySelector(".lightbox-next").addEventListener("click", (e) => {
    e.stopPropagation();
    show(index + 1);
  });
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) close();
  });
  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("open")) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(index - 1);
    if (e.key === "ArrowRight") show(index + 1);
  });
})();
