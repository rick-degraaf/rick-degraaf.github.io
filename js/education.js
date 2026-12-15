// Education Smooth Branches, Stacked Course Pyramid & Coursework Modal
(function () {
  const bscCourses = [
    ["WBMT1050", "Mathematics 1"],
    ["WBMT1051", "Mathematics 2"],
    ["WB1135", "Introductory Dynamics"],
    ["WB1530-14", "Thermodynamics"],
    ["WB1630-20", "Statics"],
    ["WB1631-15", "Mechanics of Materials"],
    ["WB1641", "Design Engineering Project 1"],
    ["WB1642", "Design Engineering Project 2"],
    ["WB1643A", "Design Engineering Project 3A"],
    ["WB1643B", "Design Engineering Project 3B"],
    ["WBMT2048", "Mathematics 3"],
    ["WBMT2049", "Mathematics 4"],
    ["WB2235", "Signal Analysis"],
    ["WB2330", "Materials Science"],
    ["WB2542", "Fluid Mechanics and Heat Transfer"],
    ["WB2630", "Advanced Mechanics"],
    ["WB2232", "Project Robotics"],
    ["WB2332", "Project Materials Sciences"],
    ["WB2543", "Process Engineering and Thermodynamics"],
    ["WB2632", "Advanced Engineering Design Project"],
    ["CO 227", "Introduction to Optimization (Non-Specialist Level)"],
    ["CS 105", "Introduction to Computer Programming 1"],
    ["MTE 322", "Electromechanical Machine Design"],
    ["PHYS 275", "Planets"],
    ["SYDE 262", "Engineering Economics of design"],
    ["WB3240", "Systems and Control Engineering"],
    ["WB3135", "Integrated Mechanical Systems"],
    ["WB3073", "The Engineer in Society"],
    ["WB3BEP-16", "Bachelor End Project"]
  ];

  const mscCourses = [
    ["RO47011", "Vision and Reflection"],
    ["RO47001", "Robot Dynamics and Control"],
    ["RO47002", "Machine Learning for Robotics"],
    ["RO47003", "Robot Software Practicals"],
    ["RO47004", "Machine Perception"],
    ["RO47005", "Planning and Decision Making"],
    ["RO47006", "Human Robot Interaction"],
    ["RO47007", "Multidisciplinary Project"],
    ["RO47008", "Robot and Society"],
    ["RO47013", "Control in Human-Robot Interaction"],
    ["RO47020", "Advanced Machine Perception"],
    ["WI4425", "Financial Markets Theory"],
    ["ME41085", "Biomechatronics"],
    ["RO57015", "RO Internship / Research Assignment"],
    ["RO57010-20", "RO Literature Research"],
    ["RO57035", "RO MSc Thesis"]
  ];

  // Build Stacked Course Code Pyramids inside the Coursework Cards
  function renderPyramid(containerId, courses, rowCounts) {
    const container = document.getElementById(containerId);
    if (!container) return;
    let idx = 0;
    rowCounts.forEach(function (count) {
      const row = document.createElement("div");
      row.className = "pyramid-row";
      for (let i = 0; i < count && idx < courses.length; i++) {
        const pill = document.createElement("span");
        pill.className = "pyramid-pill";
        pill.textContent = courses[idx][0];
        row.appendChild(pill);
        idx++;
      }
      container.appendChild(row);
    });
  }

  // 1 + 2 + 3 + 4 = 10 featured course codes stacked in a neat pyramid
  renderPyramid("bscPyramid", bscCourses, [1, 2, 3, 4, 5, 6, 7]);
  renderPyramid("mscPyramid", mscCourses, [1, 2, 3, 4, 5]);

  const dlg = document.getElementById("dlg");
  const dlgMedia = document.getElementById("dlgMedia");
  const dlgTitle = document.getElementById("dlgTitle");
  const dlgText = document.getElementById("dlgText");
  const dlgTags = document.getElementById("dlgTags");

  document.querySelectorAll(".edu-course-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const isBsc = btn.getAttribute("data-courses") === "bsc";
      const list = isBsc ? bscCourses : mscCourses;

      dlgMedia.replaceChildren();
      dlgMedia.style.display = "none";
      dlgTags.replaceChildren();
      dlgTitle.textContent = isBsc
        ? "BSc Mechanical Engineering — Coursework"
        : "MSc Robotics — Coursework";

      dlgText.innerHTML =
        '<div class="course-list-grid">' +
        list.map(function (c) {
          return '<div class="course-item"><span class="course-code">' + c[0] + '</span><span class="course-name">' + c[1] + '</span></div>';
        }).join("") +
        '</div>';

      dlg.showModal();
    });
  });


  // Draw smooth cubic Bezier curves between cards + horizontal connector with arrow
  const diagram = document.getElementById("eduDiagram");
  function updateBranches() {
    if (!diagram || window.innerWidth <= 1024) return;
    const base = diagram.getBoundingClientRect();

    function anchor(id, edge, ratio) {
      const el = document.getElementById(id);
      if (!el) return { x: 0, y: 0 };
      const r = el.getBoundingClientRect();
      const t = ratio !== undefined ? ratio : 0.5;
      if (edge === "left") {
        return { x: r.left - base.left, y: (r.top - base.top) + r.height * t };
      }
      if (edge === "right") {
        return { x: r.right - base.left, y: (r.top - base.top) + r.height * t };
      }
      return {
        x: (r.left - base.left) + r.width * t,
        y: edge === "top" ? (r.top - base.top) : (r.bottom - base.top)
      };
    }

    function setCurve(pathId, p1, p2) {
      const path = document.getElementById(pathId);
      if (!path) return;
      const midY = (p1.y + p2.y) / 2;
      path.setAttribute(
        "d",
        "M " + p1.x + " " + p1.y +
        " C " + p1.x + " " + midY + ", " + p2.x + " " + midY + ", " + p2.x + " " + p2.y
      );
    }

    // BSc branches (Top-left Exchange, Top-right Coursework, Bottom Thesis)
    setCurve("branch-bsc-exch", anchor("card-bsc-main", "top", 0.38), anchor("card-bsc-exch", "bottom", 0.5));
    setCurve("branch-bsc-course", anchor("card-bsc-main", "top", 0.62), anchor("card-bsc-course", "bottom", 0.5));
    setCurve("branch-bsc-thesis", anchor("card-bsc-main", "bottom", 0.5), anchor("card-bsc-thesis", "top", 0.5));

    // MSc branches (Top Thesis, Bottom Coursework)
    setCurve("branch-msc-thesis", anchor("card-msc-main", "top", 0.5), anchor("card-msc-thesis", "bottom", 0.5));
    setCurve("branch-msc-course", anchor("card-msc-main", "bottom", 0.5), anchor("card-msc-course", "top", 0.5));

    // Horizontal line + centered arrow between BSc and MSc
    const pBscRight = anchor("card-bsc-main", "right", 0.5);
    const pMscLeft = anchor("card-msc-main", "left", 0.5);
    const midX = (pBscRight.x + pMscLeft.x) / 2;
    const midY = (pBscRight.y + pMscLeft.y) / 2;

    const connPath = document.getElementById("branch-bsc-msc");
    if (connPath) {
      connPath.setAttribute(
        "d",
        "M " + pBscRight.x + " " + pBscRight.y +
        " C " + midX + " " + pBscRight.y + ", " + midX + " " + pMscLeft.y + ", " + pMscLeft.x + " " + pMscLeft.y
      );
    }

    const arrowGroup = document.getElementById("branch-bsc-msc-arrow");
    if (arrowGroup) {
      arrowGroup.setAttribute("transform", "translate(" + midX + ", " + midY + ")");
    }
  }

  window.addEventListener("resize", updateBranches);
  window.addEventListener("load", updateBranches);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(updateBranches);
  }
  requestAnimationFrame(updateBranches);
})();
