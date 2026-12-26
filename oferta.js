// Cole em checkout o link HTTPS da oferta de pintura. Os três botões de compra usam este campo.
window.OFERTA = { checkout: "https://pay.wiapy.com/X8LW8khBwv1", pixelId: "", preco: "29,90", precoDe: "" };
if (window.OFERTA.pixelId) {
  window.pixelId = window.OFERTA.pixelId;
  for (const src of ["utms/latest", "pixel/pixel"]) {
    const s = document.createElement("script");
    s.src = "https://cdn.utmify.com.br/scripts/" + src + ".js";
    s.async = true;
    if(src.startsWith("utms/")) {s.setAttribute("data-utmify-prevent-xcod-sck","");s.setAttribute("data-utmify-prevent-subids","")}
    document.head.append(s);
  }
}
