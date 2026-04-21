const Notification = require('../models/Notification')

const createNotification = async({
    recipient,
    sender,
    type,
    post = null,
    text = "",
}) => {
    if(String(recipient) === String(sender)) return null;

    const notification = await Notification.create({
        recipient,
        sender,
        type,
        post,
        text,
    })
    return notification 
}

module.exports = createNotification