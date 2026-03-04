import express from "express";
import { Server } from "socket.io";
import path from "path";

import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3500;
const ADMIN = "Admin";

const app = express();

app.use(express.static(path.join(__dirname, "public")));

const expressServer = app.listen(PORT, () => {
  console.log("Server is running on PORT: " + PORT);
});

// state
const UsersState = {
  users: [],
  setUsers: function (newUsersArray) {
    this.users = newUsersArray;
  },
};

const io = new Server(expressServer, {
  cors: {
    origin: process.env.NODE_ENV === "production" ? false : ["http://localhost:5500", "http://127.0.0.1:5500"],
  },
});

io.on("connection", (socket) => {
  console.log(`User ${socket.id} connected`);

  // socket

  //Upon connection only to user
  socket.emit("message", buildMsg(ADMIN, "Welcome to Chat App"));

  socket.on("enterRoom", ({ name, room }) => {
    // leave previous room
    const prevroom = getUser(socket.id)?.room;
    if (prevroom) {
      socket.leave(prevroom);
      io.to(prevroom).emit("message", buildMsg(ADMIN, `${name} has left the room`));
    }

    const user = activateUser(socket.id, name, room);

    // Cannot update u]previos room users list until
    // after the state update t=in activate user
    if (prevroom) {
      io.to(prevroom).emit("userList", {
        users: getUsersInRoom(prevroom),
      });
    }

    // join room
    socket.join(user.room);

    // To user who joined
    socket.emit("message", buildMsg(ADMIN, ` You have joined the ${user.room} chat room`));

    // To everyone else
    socket.broadcast.to(user.room).emit("message", buildMsg(ADMIN, `${user.name} has joined the room`));

    // update user list for room
    io.to(user.room).emit("userList", {
      users: getUsersInRoom(user.room),
    });
  });

  //When user dosconnects - to all others
  socket.on("disconnect", () => {
    const user = getUser(socket.id);
    userLeaveApp(user?.id);

    if (user) {
      io.to(user.room).emit("message", buildMsg(ADMIN, `${user.name} has left the room`));
      io.to(user.room).emit("userList", {
        users: getUsersInRoom(user.room),
      });
    }
    io.emit("roomList", {
      rooms: getAllactiveRooms(),
    });
    console.log(`User ${socket.id} disconnected`);
  });

  // Listen for a message event
  socket.on("message", ({ name, text }) => {
    const room = getUser(socket.id)?.room;
    if (room) {
      io.to(room).emit("message", buildMsg(name, text));
    }
  });

  //Listen for ativity
  socket.on("activity", ({ name, text }) => {
    const room = getUser(socket.id)?.room;
    if (room) {
      socket.broadcast.to(room).emit("activity", name);
    }
  });
});

function buildMsg(name, text) {
  return {
    name,
    text,
    time: new Intl.DateTimeFormat("default", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date()),
  };
}

// User functions
function activateUser(id, name, room) {
  const user = { id, name, room };
  UsersState.setUsers([...UsersState.users.filter((user) => user.id != id), user]);
  return user;
}

function userLeaveApp(id) {
  UsersState.setUsers([...UsersState.users.filter((user) => user.id != id)]);
  return UsersState.users.filter((user) => user.id == id);
}

function getUser(id) {
  return UsersState.users.find((user) => user.id === id);
}

function getUsersInRoom(room) {
  return UsersState.users.filter((user) => user.room === room);
}

function getAllactiveRooms() {
  return Array.from(new Set(UsersState.users.map((user) => user.room)));
}
