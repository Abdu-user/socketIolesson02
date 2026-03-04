const socket = io("ws://localhost:3500");

const activity = document.querySelector(".activity");
const msgInput = document.querySelector("#message");
const chaatRoom = document.querySelector("#room");
const nameInput = document.querySelector("#name");
const usersList = document.querySelector(".user-list");
const roomList = document.querySelector(".room-list");
const chatDispay = document.querySelector(".chat-display");
console.log(msgInput);

function sendMessage(e) {
  e.preventDefault();

  const name = nameInput.value.trim();
  const message = msgInput.value.trim();
  const room = chaatRoom.value.trim();

  // 1. Validation: Ensure all fields are filled before sending
  if (name && message && room) {
    socket.emit("message", {
      name: name,
      text: message,
    });

    // 2. Clear and focus
    msgInput.value = "";
  }

  msgInput.focus();
}

function enterRoom(e) {
  e.preventDefault();
  if (nameInput.value && chaatRoom.value) {
    socket.emit("enterRoom", {
      name: nameInput.value,
      room: chaatRoom.value,
    });
  }
}

document.querySelector(".form-message").addEventListener("submit", sendMessage);
document.querySelector(".form-join").addEventListener("submit", enterRoom);

msgInput.addEventListener("keypress", () => {
  socket.emit("activity", nameInput.value);
});

// Listen for messages
socket.on("message", (data) => {
  activity.textContent = "";
  const { name, text, time } = data;
  const li = document.createElement("li");
  li.className = "post";
  if (name === nameInput.value) li.className = "post post--left";
  if (name !== nameInput.value && name !== "Admin") li.className = "post post--right";

  if (name !== "Admin") {
    li.innerHTML = `
    <div 
      class="post__header ${name === nameInput.value ? "post__header--user" : "post__header--reply"}"
    >
    <span class="post__header--name">${name}</span>
    <span class="post__header--time">${time}</span>
    </div>
    <div class="post__text">${text}</div>
    `;
  } else {
    li.innerHTML = `<div class="post__text">${text}</div>`;
  }
  document.querySelector(".chat-display").appendChild(li);
  chatDispay.scrollTop = chatDispay.scrollHeight;
});

let activityTimer;
socket.on("activity", (name) => {
  activity.textContent = `${name} is typing`;

  //Clear before 3 seconds
  clearTimeout(activityTimer);

  activityTimer = setTimeout(() => {
    activity.textContent = "";
  }, 3000);
});

socket.on("userList", ({ users }) => {
  showUsers(users);
});
socket.on("roomList", ({ rooms }) => {
  showRooms(rooms);
});
function showUsers(users) {
  usersList.textContent = "";
  if (users) {
    usersList.innerHTML = `<em>Users in ${chaatRoom.value}: </em>`;
    // Join names with commas for a cleaner look
    const names = users.map((user) => user.name).join(", ");
    usersList.append(document.createTextNode(names));
  }
}

function showRooms(rooms) {
  roomList.textContent = "";
  if (rooms) {
    roomList.innerHTML = `<em>Active Rooms: </em>`;
    // 'rooms' is an array of strings like ['Lobby', 'Tech'], not objects
    const roomNames = rooms.join(", ");
    roomList.append(document.createTextNode(roomNames));
  }
}
