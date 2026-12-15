(function () {
  var sectionToggle = document.getElementById('questions-toggle');
  var sectionPanel = document.getElementById('questions-panel');
  if (!sectionToggle || !sectionPanel) return;

  function setExpanded(button, panel, expanded) {
    button.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    panel.hidden = !expanded;
    var icon = button.querySelector('.faq-icon');
    if (icon) icon.textContent = expanded ? '−' : '+';
  }

  sectionToggle.addEventListener('click', function () {
    var expanded = sectionToggle.getAttribute('aria-expanded') !== 'true';
    setExpanded(sectionToggle, sectionPanel, expanded);
  });

  var questions = Array.prototype.slice.call(sectionPanel.querySelectorAll('.faq-question'));
  questions.forEach(function (button) {
    var panel = document.getElementById(button.getAttribute('aria-controls'));
    if (!panel) return;
    button.addEventListener('click', function () {
      var willExpand = button.getAttribute('aria-expanded') !== 'true';
      questions.forEach(function (other) {
        var otherPanel = document.getElementById(other.getAttribute('aria-controls'));
        if (otherPanel) setExpanded(other, otherPanel, false);
      });
      if (willExpand) setExpanded(button, panel, true);
    });
  });
})();
