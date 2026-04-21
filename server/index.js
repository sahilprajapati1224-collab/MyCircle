require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/AuthRoute');
const userRoutes = require('./routes/UserRoute');
const postRoutes = require('./routes/PostRoute')
const messageRoutes = require('./routes/MessageRoute')
const http = require('http');
const {Server} = require('socket.io');
const NotificationRoute = require('./routes/NotificationRoute')

const app = express();
connectDB();

app.use(cors());
app.use(express.json());

const server = http.createServer(app);  
const io = new Server(server,{
    cors:{
        origin:"http://localhost:3000",
        methods:["GET","POST"]
    }
})
app.set('io', io);

const onlineUsers = new Map(); // userId -> socketId

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // join room
  socket.on("join", (userId) => {
    socket.join(userId);

    // online users me add
    onlineUsers.set(userId, socket.id);

    console.log(`User ${userId} joined`);

    // sabko online users list bhej
    io.emit("online-users", Array.from(onlineUsers.keys()));
  });

  // typing start
  socket.on("typing", ({ senderId, receiverId }) => {
    const receiverSocketId = onlineUsers.get(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("typing", { senderId });
    }
  });

  // typing stop
  socket.on("stop-typing", ({ senderId, receiverId }) => {
    const receiverSocketId = onlineUsers.get(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("stop-typing", { senderId });
    }
  });
  //seen - sent 
  socket.on("mark-seen", ({ senderId, receiverId }) => {
  const senderSocketId = onlineUsers.get(senderId);

  if (senderSocketId) {
    io.to(senderSocketId).emit("messages-seen", {
      receiverId,
    });
  }
});

     // call request
    socket.on("call-user", ({ to, from, offer, callType,callerName,callerUsername,callerPhoto }) => {
      const receiverSocketId = onlineUsers.get(to);

      if (receiverSocketId) {
        io.to(receiverSocketId).emit("incoming-call", {
          from,
          offer,
          callType,
          callerName,
          callerUsername,
          callerPhoto,
        });
      } else {
        socket.emit("user-offline");
      }
    });

    // answer call
    socket.on("answer-call", ({ to, answer }) => {
      const callerSocketId = onlineUsers.get(to);

      if (callerSocketId) {
        io.to(callerSocketId).emit("call-accepted", { answer });
      }
    });

    // reject call
    socket.on("reject-call", ({ to }) => {
      const callerSocketId = onlineUsers.get(to);

      if (callerSocketId) {
        io.to(callerSocketId).emit("call-rejected");
      }
    });

    // ICE candidate exchange
    socket.on("ice-candidate", ({ to, candidate }) => {
      const targetSocketId = onlineUsers.get(to);

      if (targetSocketId) {
        io.to(targetSocketId).emit("ice-candidate", { candidate });
      }
    });

    // end call
    socket.on("end-call", ({ to }) => {
      const targetSocketId = onlineUsers.get(to);

      if (targetSocketId) {
        io.to(targetSocketId).emit("call-ended");
      }
    });

  // disconnect
  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);

    for (let [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        onlineUsers.delete(userId);
        break;
      }
    }

    // updated list bhej
    io.emit("online-users", Array.from(onlineUsers.keys()));
  });
});

app.get('/', (req, res) => {
  res.send('Hello World!');
});
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', NotificationRoute);

server.listen(PORT,()=>{
    console.log(`Server running on port ${PORT}`)
})