// Forward page-wide pointer movement to the embedded arm.
(function () {
  const arm = document.querySelector(".robot-arm");
  let pointer = null;
  let pending = false;

  function updateArm() {
    pending = false;
    const rect = arm.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = pointer ? pointer.x - centerX : 0;
    const dy = pointer ? centerY - pointer.y : 0;
    // Keep the entire distance from the card to each viewport edge responsive.
    const reachX = dx > 0 ? window.innerWidth - centerX : centerX;
    const reachY = dy > 0 ? centerY : window.innerHeight - centerY;
    arm.contentWindow.postMessage({
      type: "arm-pointer",
      active: Boolean(pointer),
      x: Math.sign(dx) * Math.sqrt(Math.abs(dx) / Math.max(1, reachX)),
      y: Math.sign(dy) * Math.sqrt(Math.abs(dy) / Math.max(1, reachY))
    }, "*");
  }

  function scheduleUpdate() {
    if (!pending) requestAnimationFrame(updateArm);
    pending = true;
  }

  function reset() {
    pointer = null;
    scheduleUpdate();
  }

  window.addEventListener("pointermove", function (event) {
    if (event.pointerType !== "mouse") return;
    pointer = { x: event.clientX, y: event.clientY };
    scheduleUpdate();
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", reset);
  window.addEventListener("blur", reset);
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  arm.addEventListener("load", scheduleUpdate);
})();

// Experience dialogs
document.querySelectorAll("[data-exp-dialog]").forEach(function (button) {
  button.addEventListener("click", function () {
    document.getElementById(button.dataset.expDialog).showModal();
  });
});
