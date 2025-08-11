let usernameInput = document.getElementById("username");
let passwordInput = document.getElementById("password");
let messageDiv = document.getElementById("message");
let createAccountButton = document.getElementById("createAccount");
let currentUserDiv = document.getElementById("currentUser");
let logoutButton = document.getElementById("logout");

function updateLoginStatus() {
  fetch("/current-user", { credentials: "include" })
    .then((response) => {
      return response.json();
    })
    .then((data) => {
      if (data.loggedIn) {
        currentUserDiv.textContent = `Logged in as: ${data.username}`;
        logoutButton.hidden = false;
        createAccountButton.hidden = true;
      } else {
        currentUserDiv.textContent = data.message;
        logoutButton.hidden = true;
        createAccountButton.hidden = false;
      }
    })
    .catch((error) => {
      console.error(error);
      // currentUserDiv.textContent = "Not logged in";
      currentUserDiv.textContent = "Guest";
      logoutButton.hidden = true;
    });
}

updateLoginStatus();

createAccountButton.addEventListener("click", () => {
  fetch("/create", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      username: usernameInput.value,
      password: passwordInput.value,
    }),
  })
    .then((response) => {
      messageDiv.textContent = "";
      console.log("response: ", response);
      if (response.status === 400) {
        response.json().then((data) => {
          messageDiv.textContent = data.message;
        });
      } else if (response.status === 200) {
        updateLoginStatus();
        messageDiv.textContent =
          "Hello " + usernameInput.value + "! Your account has been created.";
        usernameInput.value = "";
        passwordInput.value = "";
      }
    })
    .catch((error) => {
      console.log("error: ", error);
    });
});

logoutButton.addEventListener("click", () => {
  fetch("/logout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
  }).then((response) => {
    currentUserDiv.textContent = "Guest";
    usernameInput.value = "";
    passwordInput.value = "";
    logoutButton.hidden = true;
  });
});
