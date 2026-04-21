const Message = require('../models/Message');
const createNotification = require('../Utils/createNotification')

exports.SendMessage = async(req,res)=>{
    try{

        console.log("body",req.body)
        console.log("user",req.user)
        const io = req.app.get('io');
        const senderId = req.user.id;
        const {receiverId,text} = req.body;

        if(!receiverId || !text?.trim()){
            return res.status(400).json({
                message:"Receiver and text are required"
            })
        }
        const NewMessage = await Message.create({
            sender:senderId,
            receiver:receiverId,
            text:text.trim()
        })

        const PopulatedMessage = await Message.findById(NewMessage._id).populate('sender',"username fullName profilepic").populate('receiver',"username fullName profilepic")

        const notification = await createNotification({
          recipient: receiverId,
          sender: senderId,
          type: "message",
          text: "sent you a message",
        });

        if (notification) {
          io.to(String(receiverId)).emit("new-notification", notification);
        }
        
        io.to(receiverId).emit('receive-message',PopulatedMessage);
        res.status(201).json({
            message:"Message sent successfully",
            NewMessage:PopulatedMessage
        })

    }catch(err){
        console.error("sendmessage full error",err);
        res.status(500).json({
            message:"Server error while sending message",
            error:err.message
        })
    }
}

exports.GetMessages = async(req,res)=>{
    try{
        const CurrentuserId = req.user.id;
        const otherUserId = req.params.userId;


        const messages = await Message.find({
            $or:[
                {sender:CurrentuserId,receiver:otherUserId},
                {sender:otherUserId,receiver:CurrentuserId}
            ]
        }).sort({createdAt:1}).populate('sender',"username fullName profilepic").populate('receiver',"username fullName profilepic")

        res.status(200).json(messages)
    }catch(err){
        console.error("getmessages full error",err);
        res.status(500).json({
            message:"Server error while fetching messages",
            error:err.message
        })
    }
}

exports.GetChatList = async (req, res) => {
  try {
    const currentUserId = req.user.id.toString();

    const messages = await Message.find({
      $or: [
        { sender: currentUserId },
        { receiver: currentUserId }
      ]
    })
      .sort({ createdAt: -1 })
      .populate("sender", "fullName username profilepic")
      .populate("receiver", "fullName username profilepic");

    const chatMap = new Map();

    for (const msg of messages) {
      const senderId = msg.sender._id.toString();
      const receiverId = msg.receiver._id.toString();

      const otherUser =
        senderId === currentUserId ? msg.receiver : msg.sender;

      const otherUserId = otherUser._id.toString();

      if (!chatMap.has(otherUserId)) {
        chatMap.set(otherUserId, {
          user: otherUser,
          lastMessage: msg.text,
          lastMessageTime: msg.createdAt,
          unreadCount: 0,
        });
      }
        const isUnread = msg.isRead === false || msg.isRead === undefined;

      if (
        receiverId === currentUserId &&
        senderId === otherUserId &&
        isUnread
      ) {
        const existingChat = chatMap.get(otherUserId);
        existingChat.unreadCount += 1;
        chatMap.set(otherUserId, existingChat);
      }
    }

    const chatList = Array.from(chatMap.values());

    res.status(200).json({
      success: true,
      chatList,
    });
  } catch (error) {
    console.error("GetChatList error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch chat list",
    });
  }
};

exports.MarkMessagesAsRead = async (req, res) => {
  try {
    const currentUserId = req.user.id.toString();
    const userId = req.params.userId;

    await Message.updateMany(
      {
        sender: userId,
        receiver: currentUserId,
        $or : [
          { isRead: false},
          {isRead : {$exists:false}}
        ]
       
      },
      {
        $set: { isRead: true, isSeen: true },
      }
    );

    res.status(200).json({
      success: true,
      message: "Messages marked as read",
    });
  } catch (error) {
    console.error("MarkMessagesAsRead error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to mark messages as read",
    });
  }
};