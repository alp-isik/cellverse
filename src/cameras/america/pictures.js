// The web addresses of the pictures of the American cameras. One source with one way to write them has one function here.
import { getPhenoCamPictures, getVolcanoPictures } from "../world/sources.js";

const RIVERS = "https://usgs-nims-images.s3.amazonaws.com";
const PARKS = "https://www.nps.gov/webcams-";

export const getRiverPictures = (view) => ({
  smallPicture: `${RIVERS}/thumbnail/${view}/${view}_newest.jpg`,
  fullPicture: `${RIVERS}/overlay/${view}/${view}_newest.jpg`,
  isImageOnly: true,
});

const PICTURES = {
  rivers: getRiverPictures,
  nature: getPhenoCamPictures,
  volcanoes: getVolcanoPictures,
  parks: (view) => ({
    smallPicture: null,
    fullPicture: `${PARKS}${view}`,
    isImageOnly: true,
  }),
};

export const getAmericanPictures = ({ source, view }) => PICTURES[source](view);
