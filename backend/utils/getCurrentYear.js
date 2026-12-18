const getCurrentYear = () => {
    return Number(
        new Intl.DateTimeFormat("en-US", {
            timeZone: "Asia/Kolkata",
            year: "numeric"
        }).format(new Date())
    );
};

module.exports = getCurrentYear;