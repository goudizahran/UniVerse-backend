// admins can manage any event, organisations can only manage their own events
const canManageEvent = (user, event) => {
    if (user.role === 'admin') return true;
    return user.role === 'organisation' && event.ORGANISATION_ID === user.id;
};

module.exports = {
    canManageEvent
};