// Project carousel and detail dialog
(function () {
  const projects = [
    {
      title: "Geometric & Vision-Language Models for Scene Curation",
      summary: "Search 60 driving scenes with geometric and vision-language models.",
      detailHeadings: ["Scene annotation and retrieval"],
      text:
        "As part of an internship at Siemens Digital Industries Software, I developed a tool capable of categorizing and retrieving a set of diverse automotive scenes, by using geometric foundation models & vision-language models.",
      tags: ["Computer Vision", "3D"],
      img: "assets/images/vlm-scene-curation.png",
      imgPos: "center",
      imgFit: "cover"
    },
    {
      title: "Autonomous Apple Harvesting Robot",
      summary: "Detected and localized ripe apples to within ±5 cm for a ROS 2 harvesting robot.",
      detailHeadings: ["Robot system", "Apple detection and localization"],
      text:
        "As part of a Multi-Disciplinary Project, we developed the ROS2 stack of a real harvesting robot in a team of 5. The robot's functionality included unfamiliar orchard mapping & navigation, apple detection & localization, and manipulator control & grasping.\n\n" +
        "I was responsible for the apple vision system, fine-tuning YOLOv8 on a self-collected and labeled dataset for real-time apple detection & classification. Combined with segmenting these targets from stereo vision, the system is able to detect ripe apples and locate them within ±5 cm.",
      tags: ["Python", "ROS2", "Computer Vision", "ML"],
      img: "assets/images/mdp-robot-2025.webp",
      imgPos: "center",
      imgFit: "cover"
    },
    {
      title: "Haptic Handwriting Trainer",
      summary: "Guided users through unfamiliar Greek symbols and reduced writing error in a 14-person trial.",
      detailHeadings: ["Haptic interface", "Guidance and evaluation"],
      text:
        "As part of Control in Human-Robot Interaction, in a team of 4 we developed an impedance-controlled haptic application using a Haply device.\n\n" +
        "The application aimed at guiding users through the writing of unfamiliar Greek symbols, using Dynamic Time Warping for trajectory alignment and a dynamic ellipsoidal haptic correcting feedback, reducing writing error across a 14-participant trial.",
      tags: ["Impedance Control", "Python", "Human Robot Interaction"],
      img: "assets/animations/handwriting-guide.gif",
      imgPos: "center",
      imgFit: "cover"
    },
    {
      title: "Camera and LiDAR Fusion for 3D Object Detection",
      summary: "Improved 3D object detection by 10.9% mAP over the CenterPoint baseline.",
      detailHeadings: ["CenterPoint extension", "Fusion results"],
      text:
        "As part of the Advanced Machine Perception project, we extended the CenterPoint framework with a camera modality in a team of 4.\n\n" +
        "By adding a camera encoder and fusing BEV features, we improved 3D object detection accuracy by +10.9% mAP over baseline on the View-of-Delft dataset.",
      tags: ["Computer Vision", "Machine Learning"],
      img: "assets/images/bev-fusion-project.jpg",
      imgPos: "center",
      imgFit: "contain"
    },
    {
      title: "Tactile Gripper",
      summary: "Designed a backdrivable gripper that could pick up a delicate nectarine.",
      detailHeadings: ["Mechanical prototype", "Linkage, drive, and grasping tests"],
      text:
        "As part of my Bachelor Thesis in a team of 4, we designed, prototyped and tested a 3D mechanical design for a tactile gripper.\n\n" +
        "I designed and parameterized a straight-line linkage for straight-line grasping, and a capstan drive for maximal backdrivability and control. " +
        "The gripper ended up successfully grasping a delicate nectarine using impedance control.",
      tags: ["CAD", "Rapid Prototyping", "Impedance Control", "Linkage & Transmission Design"],
      video: "assets/animations/tactile-gripper.mp4",
      imgPos: "center 40%",
      imgFit: "cover"
    }
  ];

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  const grid = document.getElementById("projectCarousel");
  const dlg = document.getElementById("dlg");

  const mediaObserver = new IntersectionObserver(function (entries) {
    for (const entry of entries) {
      const video = entry.target;
      if (entry.isIntersecting) {
        video.play().catch(function (error) {
          if (error.name === "NotAllowedError") video.controls = true;
        });
      } else {
        video.pause();
      }
    }
  });
  document.querySelectorAll("video.exp-media").forEach(video => mediaObserver.observe(video));

  function projectMedia(project, inDialog) {
    const media = document.createElement(project.video ? "video" : "img");
    if (project.video) {
      media.muted = true;
      media.loop = true;
      media.playsInline = true;
      media.preload = "none";
      media.controls = inDialog;
      media.setAttribute("aria-label", project.title);
      mediaObserver.observe(media);
    } else {
      media.alt = inDialog ? project.title : "";
      if (!inDialog) media.loading = "lazy";
    }
    media.src = project.video || project.img;
    media.draggable = false;
    if (!inDialog) {
      media.style.objectPosition = project.imgPos;
      media.classList.toggle("fit-contain", project.imgFit === "contain");
    }
    return media;
  }

  dlg.addEventListener("close", function () {
    const video = dlg.querySelector("video");
    if (video) {
      mediaObserver.unobserve(video);
      video.pause();
      video.remove();
    }
  });

  function openProject(i) {
    slide = null;
    const p = projects[i];

    const media = document.getElementById("dlgMedia");
    media.replaceChildren(projectMedia(p, true));
    media.style.display = "block";

    document.getElementById("dlgTitle").textContent = p.title;

    const body = document.getElementById("dlgText");
    body.replaceChildren();
    const details = document.createElement("ul");
    details.className = "exp-detail-list";
    details.setAttribute("role", "list");
    p.text.split("\n\n").forEach(function (para, index) {
      const row = document.createElement("li");
      const heading = document.createElement("h4");
      heading.textContent = p.detailHeadings[index];
      const text = document.createElement("p");
      text.textContent = para;
      row.append(heading, text);
      details.appendChild(row);
    });
    body.appendChild(details);

    const tagBox = document.getElementById("dlgTags");
    tagBox.replaceChildren();
    p.tags.forEach(function (t) {
      const s = document.createElement("span");
      s.textContent = t;
      tagBox.appendChild(s);
    });

    dlg.showModal();
    dlg.scrollTop = 0;
  }

  const cards = projects.map(function (p, i) {
    const card = document.createElement("article");
    card.className = "project-card";

    card.innerHTML =
      '<div class="project-media"></div>' +
      '<h3>' + esc(p.title) + '</h3>' +
      '<p class="project-summary">' + esc(p.summary) + '</p>' +
      '<div class="project-card-footer">' +
        '<ul class="skill-tags" role="list">' +
          p.tags.map(function (tag) { return '<li class="skill-tag">' + esc(tag) + '</li>'; }).join("") +
        '</ul>' +
        '<button type="button" class="exp-action" aria-haspopup="dialog" aria-label="View details for ' +
          esc(p.title) + '">View details</button>' +
      '</div>';

    card.querySelector(".project-media").appendChild(projectMedia(p, false));
    card.querySelector("button").addEventListener("click", function () { openProject(i); });
    grid.appendChild(card);
    return card;
  });

  document.getElementById("dlgClose").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const toggle = document.getElementById("toggleProjects");
  let paused = reducedMotion.matches;
  let visible = false;
  let hovering = false;
  let drag = null;
  let step = 0;
  let position = 0;
  let slide = null;
  let frame = 0;
  let lastTime = 0;

  // Move each original card around the loop, keeping its button and focus intact.
  function paint() {
    cards.forEach(function (card, index) {
      const offset = index - position;
      const slot = offset - cards.length * Math.floor((offset + 1) / cards.length);
      card.style.translate = (slot - index) * step + "px";
    });
  }

  function canPlay() {
    return visible && !document.hidden && !dlg.open && !drag && !paused &&
      !hovering && !grid.querySelector(":focus-visible");
  }

  function schedule() {
    if (!frame && (slide || canPlay())) frame = requestAnimationFrame(animate);
  }

  function animate(now) {
    frame = 0;
    if (slide) {
      const t = Math.min(1, (now - slide.start) / 360);
      position = slide.to + (slide.from - slide.to) * (1 - t) ** 3;
      if (t === 1) slide = null;
    } else if (canPlay() && step) {
      position += Math.min(now - lastTime, 50) * 0.022 / step;
    }
    lastTime = now;
    paint();
    schedule();
  }

  function goTo(target) {
    if (reducedMotion.matches) {
      position = target;
      paint();
      return;
    }
    slide = { from: position, to: target, start: performance.now() };
    schedule();
  }

  function advance(direction) {
    const current = slide ? slide.to : position;
    goTo(direction > 0 ? Math.floor(current) + 1 : Math.ceil(current) - 1);
  }

  document.getElementById("prevProject").onclick = () => advance(-1);
  document.getElementById("nextProject").onclick = () => advance(1);

  function updateToggle() {
    toggle.classList.toggle("is-paused", paused);
    toggle.setAttribute("aria-label", paused ? "Play carousel" : "Pause carousel");
    schedule();
  }

  toggle.onclick = function () {
    paused = !paused;
    if (paused) slide = null;
    updateToggle();
  };
  reducedMotion.addEventListener("change", function () {
    paused = reducedMotion.matches;
    slide = null;
    updateToggle();
  });
  updateToggle();

  new ResizeObserver(function () {
    step = cards[0].getBoundingClientRect().width + parseFloat(getComputedStyle(grid).columnGap);
    paint();
  }).observe(grid);
  new IntersectionObserver(function ([entry]) {
    visible = entry.isIntersecting;
    schedule();
  }).observe(grid);

  grid.addEventListener("pointerenter", function (event) {
    hovering = event.pointerType === "mouse";
  });
  grid.addEventListener("pointerleave", function () {
    hovering = false;
    schedule();
  });
  grid.addEventListener("pointerdown", function (event) {
    if (!event.isPrimary || event.button !== 0 || event.target.closest("button")) return;
    slide = null;
    drag = { id: event.pointerId, x: event.clientX, start: position };
    grid.setPointerCapture(event.pointerId);
    grid.classList.add("dragging");
  });
  grid.addEventListener("pointermove", function (event) {
    if (!drag || drag.id !== event.pointerId || !step) return;
    position = drag.start + (drag.x - event.clientX) / step;
    paint();
  });
  grid.addEventListener("lostpointercapture", function (event) {
    if (!drag || drag.id !== event.pointerId) return;
    const distance = position - drag.start;
    const start = drag.start;
    drag = null;
    grid.classList.remove("dragging");
    if (Math.abs(distance) > 0.08) {
      goTo(distance > 0 ? Math.ceil(position) : Math.floor(position));
    } else {
      goTo(start);
    }
  });

  grid.addEventListener("focusin", function (event) {
    if (!event.target.matches(":focus-visible")) return;
    const card = event.target.closest(".project-card");
    const bounds = grid.getBoundingClientRect();
    const rect = card.getBoundingClientRect();
    if (rect.left < bounds.left - 1 || rect.right > bounds.right + 1) {
      slide = null;
      position = cards.indexOf(card);
      paint();
    }
  });
  grid.addEventListener("focusout", () => requestAnimationFrame(schedule));
  dlg.addEventListener("close", schedule);
  document.addEventListener("visibilitychange", schedule);
})();
