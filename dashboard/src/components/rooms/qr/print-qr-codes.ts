/** Opens the browser print dialog after the QR images have rendered. */
export function printQrCodes() {
  document.body.classList.add("printing-qr");
  const cleanup = () => {
    document.body.classList.remove("printing-qr");
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);

  window.setTimeout(() => {
    const images = Array.from(document.querySelectorAll<HTMLImageElement>(".print-sheet img"));
    const pending = images
      .filter((image) => !image.complete)
      .map(
        (image) =>
          new Promise<void>((resolve) => {
            image.addEventListener("load", () => resolve(), { once: true });
            image.addEventListener("error", () => resolve(), { once: true });
          }),
      );
    void Promise.all(pending).then(() => {
      try {
        window.print();
      } catch (error) {
        console.warn("Could not open the print dialog.", error);
        cleanup();
      }
      // Some browsers do not fire afterprint. Clear the print mode later as a fallback.
      window.setTimeout(cleanup, 60000);
    });
  }, 300);
}
