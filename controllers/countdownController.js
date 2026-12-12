// release date of avengers: doomsday in egypt (cairo time)
const target = new Date('2026-12-16T00:00:00+02:00');

const getCountdown = (req, res) => {
    // time left in milliseconds, calculated on the server
    let timeLeft = target - Date.now();
    // stop at zero instead of going negative
    if (timeLeft < 0) timeLeft = 0;
    res.status(200).json({ timeLeft: timeLeft });
};

module.exports = { getCountdown };