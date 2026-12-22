// Scroll mode comes from the IMMERSIVE_SCROLL feature flag (src/config/flags.ts),
// rendered onto <html data-scroll="immersive|simple"> by Layout.astro.
var IMMERSIVE = document.documentElement.getAttribute('data-scroll') !== 'simple';

// Measure sticky index height and set CSS variable for meta bar top
var updateStickyMetrics = (function () {
  var indexSticky = document.getElementById('index-sticky');
  if (!IMMERSIVE || !indexSticky) return function () {};

  function update() {
    var headerHeight = parseInt(getComputedStyle(indexSticky).top, 10) || 68;
    var stickyBottom = headerHeight + indexSticky.offsetHeight;
    document.documentElement.style.setProperty('--meta-bar-top', stickyBottom + 'px');
  }

  update();
  window.addEventListener('resize', update);
  return update;
})();

// Hero blur as work section overlaps
(function () {
  var workSection = document.getElementById('work');
  var heroHeadline = document.querySelector('.hero-headline');
  var heroBottom = document.querySelector('.hero-bottom');
  if (!IMMERSIVE || !workSection || !heroHeadline) return;

  var ticking = false;

  window.addEventListener('scroll', function () {
    if (!ticking) {
      requestAnimationFrame(function () {
        var vh = window.innerHeight;
        var workTop = workSection.getBoundingClientRect().top;
        // Start blurring when work section top crosses the midpoint of viewport
        // Full blur when work top reaches ~20% from top
        var start = vh * 0.55;  // begin blur
        var end = vh * 0.2;     // full blur

        if (workTop >= start) {
          // No blur
          heroHeadline.style.filter = '';
          heroHeadline.style.opacity = '';
          heroHeadline.style.visibility = '';
          if (heroBottom) {
            heroBottom.style.filter = '';
            heroBottom.style.opacity = '';
            heroBottom.style.visibility = '';
          }
        } else if (workTop <= end) {
          // Fully hidden — prevent bleed-through behind work section
          heroHeadline.style.filter = 'blur(12px)';
          heroHeadline.style.opacity = '0';
          heroHeadline.style.visibility = 'hidden';
          if (heroBottom) {
            heroBottom.style.filter = 'blur(8px)';
            heroBottom.style.opacity = '0';
            heroBottom.style.visibility = 'hidden';
          }
        } else {
          // Interpolate
          var progress = 1 - (workTop - end) / (start - end);
          var blur = progress * 12;
          var opacity = 1 - progress * 0.7;
          heroHeadline.style.filter = 'blur(' + blur.toFixed(1) + 'px)';
          heroHeadline.style.opacity = opacity.toFixed(2);
          heroHeadline.style.visibility = '';
          if (heroBottom) {
            heroBottom.style.filter = 'blur(' + (progress * 8).toFixed(1) + 'px)';
            heroBottom.style.opacity = (1 - progress * 0.8).toFixed(2);
            heroBottom.style.visibility = '';
          }
        }
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
})();

// Smooth-scroll anchor links
document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
  anchor.addEventListener('click', function (e) {
    var target = document.querySelector(this.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth' });
    }
  });
});

// Play/pause autoplay videos when in view
(function () {
  var videos = document.querySelectorAll('video[autoplay]');
  if (!videos.length) return;

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.play();
        } else {
          entry.target.pause();
        }
      });
    },
    { threshold: 0.25 }
  );

  videos.forEach(function (video) {
    observer.observe(video);
  });
})();

// Highlight active project in the sticky index table + auto-scroll between projects/timeline
(function () {
  var projects = document.querySelectorAll('article.project[id^="project-"]');
  var indexRows = document.querySelectorAll('[data-index-for]');
  var indexSticky = document.getElementById('index-sticky');
  var projectIndex = document.getElementById('project-index');
  var timelineEl = document.getElementById('timeline');
  if (!IMMERSIVE) return;
  if (!projects.length || !indexRows.length || !indexSticky || !timelineEl) return;

  var projectList = Array.prototype.slice.call(projects);
  var lastProject = projectList[projectList.length - 1];
  var currentActive = null;
  var isAutoScrolling = false;
  var cooldown = false;
  var stickyHidden = false;

  // No initial max-height — only set when toggling is-hidden

  // --- Highlight active project ---
  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          currentActive = entry.target.id;
        }
      });
      updateHighlight();
    },
    { rootMargin: '-80px 0px -50% 0px', threshold: 0 }
  );

  projects.forEach(function (project) {
    observer.observe(project);
  });

  function updateHighlight() {
    var anyActive = currentActive !== null;
    indexRows.forEach(function (row) {
      var forProject = row.getAttribute('data-index-for');
      if (anyActive) {
        if (forProject === currentActive) {
          row.classList.add('is-active');
          row.classList.remove('is-dimmed');
        } else {
          row.classList.remove('is-active');
          row.classList.add('is-dimmed');
        }
      } else {
        row.classList.remove('is-active', 'is-dimmed');
      }
    });
  }

  // --- Auto-scroll between projects AND from last project to timeline ---
  window.addEventListener('wheel', function (e) {
    if (isAutoScrolling || cooldown) return;

    // Scrolling DOWN
    if (e.deltaY > 0) {
      for (var i = 0; i < projectList.length; i++) {
        var media = projectList[i].querySelector('.project-media');
        if (!media) continue;
        var placeholders = media.querySelectorAll('.media-placeholder');
        if (!placeholders.length) continue;

        var last = placeholders[placeholders.length - 1];
        var rect = last.getBoundingClientRect();

        // Last placeholder bottom is within the viewport
        if (rect.bottom <= window.innerHeight && rect.top > 0) {
          var isLast = (i === projectList.length - 1);
          var scrollTarget = isLast ? timelineEl : projectList[i + 1];

          isAutoScrolling = true;
          cooldown = true;
          e.preventDefault();

          if (isLast) {
            // Hide the sticky bar, then scroll to timeline
            hideStickyBar(function () {
              scrollToElement(scrollTarget, getHeaderHeight(), function () {
                isAutoScrolling = false;
                setTimeout(function () { cooldown = false; }, 400);
              });
            });
          } else {
            var stickyOffset = parseInt(
              getComputedStyle(document.documentElement)
                .getPropertyValue('--meta-bar-top'), 10
            ) || 68;
            scrollToElement(scrollTarget, stickyOffset, function () {
              isAutoScrolling = false;
              setTimeout(function () { cooldown = false; }, 400);
            });
          }
          return;
        }
      }
    }

    // Scrolling UP — from timeline back to last project
    if (e.deltaY < 0 && stickyHidden) {
      var timelineRect = timelineEl.getBoundingClientRect();
      var headerH = getHeaderHeight();
      // Timeline top is near the header (user is at the very top of timeline)
      if (timelineRect.top >= headerH - 5 && timelineRect.top <= headerH + 60) {
        isAutoScrolling = true;
        cooldown = true;
        e.preventDefault();

        showStickyBar(function () {
          var stickyOffset = parseInt(
            getComputedStyle(document.documentElement)
              .getPropertyValue('--meta-bar-top'), 10
          ) || 68;
          scrollToElement(lastProject, stickyOffset, function () {
            isAutoScrolling = false;
            setTimeout(function () { cooldown = false; }, 400);
          });
        });
        return;
      }
    }
  }, { passive: false });

  // --- Clear highlight when scrolling back above projects ---
  var workSection = document.getElementById('work');
  if (workSection) {
    var workObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) {
            currentActive = null;
            updateHighlight();
          }
        });
      },
      { threshold: 0 }
    );
    workObserver.observe(workSection);
  }

  // --- Helpers ---
  function getHeaderHeight() {
    var header = document.querySelector('.header');
    return header ? header.offsetHeight : 68;
  }

  function hideStickyBar(callback) {
    stickyHidden = true;
    indexSticky.classList.add('is-hidden');
    setTimeout(function () {
      updateStickyMetrics();
      if (callback) callback();
    }, 420);
  }

  function showStickyBar(callback) {
    stickyHidden = false;
    indexSticky.classList.remove('is-hidden');
    // Clear any inline max-height so it returns to natural size
    indexSticky.style.maxHeight = '';
    setTimeout(function () {
      updateStickyMetrics();
      if (callback) callback();
    }, 420);
  }

  function scrollToElement(el, offset, callback) {
    var targetY = el.getBoundingClientRect().top + window.pageYOffset - offset;
    window.scrollTo({ top: targetY, behavior: 'smooth' });

    var checkDone = setInterval(function () {
      if (Math.abs(window.pageYOffset - targetY) < 3) {
        clearInterval(checkDone);
        if (callback) callback();
      }
    }, 50);

    // Safety timeout
    setTimeout(function () {
      clearInterval(checkDone);
      if (callback) callback();
    }, 1500);
  }
})();
