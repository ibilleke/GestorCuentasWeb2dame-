// JavaScript externo (compatible con la CSP de helmet: sin inline scripts).
// Pide confirmacion antes de enviar formularios con [data-confirm].
document.addEventListener("submit", function (event) {
  var form = event.target;
  if (form instanceof HTMLFormElement && form.hasAttribute("data-confirm")) {
    var mensaje = form.getAttribute("data-confirm") || "Estas seguro?";
    if (!window.confirm(mensaje)) {
      event.preventDefault();
    }
  }
});
