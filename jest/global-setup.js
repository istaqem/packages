// The tests run on one clock wherever the machine is: Algiers (UTC+1, no daylight saving). The packages take the
// place's time zone as an argument; this only fixes what "local time" means for the few tests that build a Date
// from local parts.
module.exports = () => {
  process.env.TZ = 'Africa/Algiers';
};
