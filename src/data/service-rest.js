// Gives a service that refuses everything a rest, longer each time, and then asks one thing to see if it works again.
const REST_MS = [5, 15, 30, 60, 120, 300].map((seconds) => seconds * 1000);
// One lost answer says nothing about the service, but so many in a row do.
const DOWN_AFTER = 8;

// goOn: runs when a rest is over.
export function createServiceRest(goOn) {
  let failsInRow = 0;
  let rests = 0;
  let timer = null;

  function endRest() {
    clearTimeout(timer);
    timer = null;
    goOn();
  }

  addEventListener("online", () => timer !== null && endRest());

  const isDown = () => failsInRow >= DOWN_AFTER;
  return {
    isDown,
    // How many questions it may get at a time, of the most that it gets when it works.
    getRoom(most) {
      if (!isDown()) {
        return most;
      }
      return timer === null ? 1 : 0;
    },
    works() {
      clearTimeout(timer);
      timer = null;
      failsInRow = 0;
      rests = 0;
    },
    fails() {
      failsInRow += 1;
      // The last answers of before the rest still come in.
      if (isDown() && timer === null) {
        timer = setTimeout(endRest, REST_MS[Math.min(rests, REST_MS.length - 1)]);
        rests += 1;
      }
    },
  };
}
