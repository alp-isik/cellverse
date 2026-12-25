// The boxes of the window that words and buttons take. They are measured only when one of them changes its size, never in a frame.
export function followFixedBoxes(elements) {
  let boxes = [];
  const measure = () => {
    boxes = [...elements]
      .map((element) => element.getBoundingClientRect())
      .filter(({ width }) => width > 0);
  };
  const observer = new ResizeObserver(measure);
  elements.forEach((element) => observer.observe(element));
  addEventListener("resize", measure);
  measure();
  return () => boxes;
}
