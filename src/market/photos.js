/**
 * PHOTOS for the marketplace sample data (sources: docs/photo-sources.md).
 *
 * WORK      photos of past work, by category. None shows a business name, a
 *           phone number or a number plate: customers only learn the business
 *           once a booking is accepted.
 * OWN_WORK  one contractor's own photos, shown before the category's
 * REWIRE    the sample rewire: before, during (20 photos) and finished
 * OWN_FACES portraits for the people written by hand in contractors.js
 * FACES     portraits for the people people.js makes up. `sex` and `group`
 *           pick a name that fits the picture. Each face is used once.
 */
const w = (file, alt) => ({ src: `/assets/market/work/${file}.webp`, alt });
const f = (file, sex, group) => ({ src: `/assets/market/faces/${file}.webp`, sex, group });

export const WORK = {
  electrician: [
    w("electrician-1758101755", "Testing breakers with a multimeter"),
    w("electrician-1635335874", "Wiring inside a distribution board"),
    w("electrician-1544724569", "Labelled breakers in a control panel"),
    w("electrician-1576446470", "New row of breakers with blue neutral wires"),
    w("electrician-1601462904", "Colour-coded cables before connection"),
    w("electrician-1780034766", "Finished control panel with neat cabling"),
    w("electrician-1621905251", "Fitting an outdoor switch box"),
    w("electrician-1724041875", "Close view of installed solar panels"),
    w("electrician-1668097613", "Fixing solar panels in place with a drill"),
    w("electrician-1624397640", "Lifting a solar panel onto a roof"),
    w("electrician-1780445392", "Solar panels on a tiled roof"),
    w("electrician-1655300256", "House with solar panels on the roof"),
  ],
  plumber: [
    w("plumber-1676210134A", "Connecting a waste pipe under a sink"),
    w("plumber-1749532125", "Repairing pipes behind a bathroom wall"),
    w("plumber-1768321918", "New water pipes before the wall is closed"),
    w("plumber-1542013936", "Testing a kitchen tap"),
    w("plumber-1620653713", "Tightening a fitting on a water heater"),
    w("plumber-1676210134B", "Tightening a water heater connection"),
    w("plumber-1676210134C", "Working on toilet pipework"),
    w("plumber-1542855368", "New basin tap"),
    w("plumber-1714399417", "Bathroom sink with a new steel tap"),
    w("plumber-1613849925", "Basin with a three-piece tap set"),
    w("plumber-1609208522", "Fitted basin with a black tap"),
    w("plumber-1646592491", "Finished basin and mirror"),
    w("plumber-1620626011", "New bathroom with a free-standing bath"),
    w("plumber-1629079447", "Finished shower room with two basins"),
  ],
  ac: [
    w("ac-1718203862", "Outdoor AC unit on a brick wall"),
    w("ac-1776860150", "Three outdoor units mounted on a wall"),
    w("ac-1698479603", "Outdoor units opened for cleaning"),
    w("ac-1667983453", "Four outdoor units on an office wall"),
    w("ac-1761330440", "Split unit above a living room wall"),
    w("ac-1776860155", "Outdoor unit beside a house"),
    w("ac-1651474738", "Outdoor condenser in a garden"),
    w("ac-1759772238", "Split unit with tidy white piping"),
  ],
  painter: [
    w("painter-1554995207", "Living room with a green feature wall"),
    w("painter-1768839725", "Smoothing a wall with trowels"),
    w("painter-1613844044", "Painting the outside of a white house"),
    w("painter-1742900280", "Painting a tall outside wall"),
    w("painter-1511822148", "Rolling red and blue paint in a hall"),
    w("painter-1634638415", "Room painted in slate blue"),
    w("painter-1615971677", "Living room with dark blue panelled walls"),
    w("painter-1581467695", "Living room with dark grey walls"),
    w("painter-1631509824", "Bright living room with fresh white walls"),
    w("painter-1632120377", "Living room in warm cream"),
    w("painter-1560184897", "Painted porch with blue boards"),
    w("painter-1574359411", "Repainting the outside of a two-storey house"),
    w("painter-1652829069", "Priming a floor with a roller"),
  ],
  carpenter: [
    w("carpenter-1722349674", "Fitted oak wardrobe with mirrors"),
    w("carpenter-1784651858", "Tall wardrobe with black handles"),
    w("carpenter-1791140842", "Walk-in wardrobe with lit shelves"),
    w("carpenter-1558997519", "Two-door wooden cupboard"),
    w("carpenter-1769690398", "White wardrobe along a bedroom wall"),
    w("carpenter-1626081063", "Measuring boards on a workbench"),
    w("carpenter-1561297331", "Sanding a table top"),
    w("carpenter-1659930087", "Marking a board before cutting"),
    w("carpenter-1600489000", "Dark green kitchen cabinets"),
    w("carpenter-1771888703", "Long kitchen with light wood cabinets"),
    w("carpenter-1771371282", "Wooden kitchen cabinets under a wide window"),
    w("carpenter-1609241506", "Kitchen units with a built-in oven"),
    w("carpenter-1622372738", "Wooden kitchen wall unit and breakfast bar"),
    w("carpenter-1779031242", "Shaping a piece of wood in the workshop"),
  ],
  generator: [
    w("generator-1658260867", "Portable petrol generator"),
    w("generator-1705051278", "Large outdoor power unit on a concrete base"),
    w("generator-1759692071", "Generator control panel opened for repair"),
    w("generator-1637296001", "Air filter and gauge on a diesel set"),
    w("generator-1777893098", "Rebuilt engine on a stand"),
    w("generator-1554231063", "Diesel engine block after cleaning"),
    w("generator-1653878729", "Row of cylinder heads on a large engine"),
  ],
  tiler: [
    w("tiler-1523350165", "Green and white wall tiles"),
    w("tiler-1551893478", "Patterned floor tiles"),
    w("tiler-1523413363", "Pressing a wall tile into place"),
    w("tiler-1523413307", "Setting the first row of a splashback"),
    w("tiler-1548967199", "Pink marble wall tiles"),
    w("tiler-1690983321", "Pale stone tiles with thin joints"),
    w("tiler-1541320779", "Blue and white patterned tiles"),
    w("tiler-1667710059", "Narrow green tiles set upright"),
    w("tiler-1782765251", "Blue and white mosaic"),
    w("tiler-1781445781", "White brick-pattern wall tiles"),
    w("tiler-1706629503", "Large marble floor tiles in a salon"),
    w("tiler-1521783593", "Bathroom with stone wall tiles"),
    w("tiler-1580398562", "White diamond-pattern tiles"),
    w("tiler-1650894622", "Bathroom with a marble feature wall"),
    w("tiler-1676984290", "Interlocking path through a garden"),
    w("tiler-1551394846", "Concrete slabs with grass joints"),
    w("tiler-1763462980", "Hexagon paving along a walkway"),
  ],
  mechanic: [
    w("mechanic-1775590766", "Tightening a bolt under the bonnet"),
    w("mechanic-1625047509", "Inspecting an engine"),
    w("mechanic-1486262715", "New belt on an engine"),
    w("mechanic-1619642751", "Working by the radiator with a spanner"),
    w("mechanic-1727893119", "Cars being serviced in a workshop"),
    w("mechanic-1781751420", "Engine bay after a service"),
    w("mechanic-1779263569", "Alternator and hoses during a repair"),
    w("mechanic-1552656967", "Rebuilt engine with polished pipes"),
    w("mechanic-1429772011", "Timing chain with the cover off"),
  ],
  surveyor: [
    w("surveyor-1682663810", "GPS receiver on a tripod by a building site"),
    w("surveyor-1545186070", "Taking a level reading on site"),
    w("surveyor-1654643353", "Measuring with a total station by the water"),
    w("surveyor-1766830110", "Setting up a total station in long grass"),
    w("surveyor-1610081340", "Marking a point on open land, from above"),
    w("surveyor-1607134541", "Reading angles with a total station"),
    w("surveyor-1610079874", "Survey pole beside a boundary fence"),
    w("surveyor-1526593714", "Total station ready for a survey"),
  ],
  qhse: [
    w("qhse-1742112125", "Going through a checklist with a site worker"),
    w("qhse-1737874960", "Site safety talk with a foreman"),
    w("qhse-1647088026", "Taking notes with a radio on site"),
    w("qhse-1612725118", "Checking a lift on a building site"),
    w("qhse-1631171992", "Checking scaffold and steelwork"),
    w("qhse-1674123055", "Concrete frame under inspection"),
    w("qhse-1555963966", "Checking a safety harness at height"),
    w("qhse-1597502310", "Work on overhead lines from a platform"),
  ],
};

export const OWN_WORK = {
  chinedu: [
    w("chinedu-1", "Distribution board with two rows of breakers, wired and labelled"),
    w("chinedu-2", "Wall-mounted inverter and battery in a bright room"),
    w("chinedu-3", "Living room with new ceiling lights"),
  ],
};

/* the live rewire: `site` is the update of day 2, a real one can have 20 */
const r = (n, alt) => w(`rewire-${n}`, alt);
export const REWIRE = {
  before: [r(1596480330945, "Old junction boxes on the outside wall"), w("electrician-1601462904", "Loose cables behind the old board"), w("electrician-1576446470", "The breakers we have now")],
  site: [
    r(1695886517913, "Sitting room, walls opened for the new cable runs"),
    r(1767514536575, "New cables at a socket point in bedroom 2"),
    r(1695886517975, "Conduits brought down to the switch point"),
    r(1687819280272, "Marking the first socket position"),
    w("electrician-1621905251", "Fitting the outdoor switch box"),
    w("chinedu-1", "New distribution board, wired and labelled"),
    r(1768321902260, "Cables run through the bedroom 1 partition"),
    r(1768321902263, "Socket boxes set along the bedroom 1 wall"),
    r(1768321904126, "Junction box beside the bedroom 2 window"),
    r(1751486289943, "Old kitchen socket taken off the wall"),
    r(1751486289945, "Socket point fixed in bedroom 1"),
    r(1695886517962, "New cable ready to pull in bedroom 3"),
    r(1768321909805, "Bedroom 3 before the cables went in"),
    r(1768321903836, "Kitchen wall opened for the cooker cable"),
    r(1768321912161, "Cables coiled, ready to connect in the corridor"),
    r(1768321914149, "Corridor ceiling opened for the main cables"),
    w("electrician-1758101755", "Testing the breakers"),
    w("electrician-1635335874", "Wiring inside the new board"),
    w("electrician-1544724569", "Breakers labelled room by room"),
    w("electrician-1780034766", "Cables tidied before closing up"),
  ],
  final: [w("chinedu-1", "New distribution board, wired and labelled"), w("chinedu-3", "Sitting room with all the lights on"), w("electrician-1544724569", "Breakers labelled room by room"), r(1687819280272, "Fitting the last socket cover"), w("electrician-1758101755", "Final test on the breakers")],
};

export const OWN_FACES = Object.fromEntries(
  ["yusuf", "ngozi", "ifeanyi", "musa", "femi", "uche", "gbenga", "segun", "chukwuma", "damilola", "obinna", "godwin", "emeka", "tobi", "lateef", "babatunde", "chidi", "blessing", "grace", "rukayat"]
    .map((id) => [id, `/assets/market/faces/${id}.webp`])
);

export const FACES = {
  electrician: [f("e1", "m"), f("e2", "m"), f("e3", "m"), f("e4", "m"), f("e5", "m")],
  plumber: [f("p1", "m"), f("p3", "w", "Yoruba")],
  ac: [f("a1", "m"), f("a2", "w")],
  painter: [f("t1", "w"), f("q1", "w")],
  carpenter: [f("c1", "m"), f("c2", "m")],
  tiler: [f("t2", "m")],
  mechanic: [f("m2", "m"), f("m4", "w"), f("m5", "m")],
  nanny: [f("n1", "w"), f("n4", "w", "Yoruba"), f("n2", "w"), f("n3", "w"), f("n5", "w"), f("n6", "w"), f("n7", "w"), f("n9", "w")],
  surveyor: [f("p2", "m"), f("v2", "w")],
  doctor: [f("d1", "m"), f("d4", "w"), f("d5", "m"), f("d2", "w"), f("d3", "m"), f("d7", "w"), f("d6", "w")],
  qhse: [f("e6", "w")],
};
