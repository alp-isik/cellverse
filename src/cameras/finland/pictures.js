// The pictures of Fintraffic / digitraffic.fi (no key), for the chosen views (finland.js) and for the plain road cameras (../roads/).
const PICTURES = "https://weathercam.digitraffic.fi";

export const FINNISH_ROADS = {
  name: "Fintraffic / digitraffic.fi",
  link: "https://www.digitraffic.fi/en/",
  license: "CC BY 4.0",
  licenseLink: "https://creativecommons.org/licenses/by/4.0/",
};

// view: the number of the camera and its direction, such as "C0150301".
export function getFinnishPictures(view) {
  const picture = `${PICTURES}/${view}.jpg`;
  return {
    smallPicture: `${picture}?thumbnail=true`,
    fullPicture: picture,
    // The camera writes the name of its road into the top of the picture, some on a black bar.
    crop: { top: 6 },
  };
}
