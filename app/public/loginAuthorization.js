let usernameInput = document.getElementById("username");
let passwordInput = document.getElementById("password");
let messageDiv = document.getElementById("message");
let loginButton = document.getElementById("login");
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
        loginButton.hidden = true;

        localStorage.setItem("loggedInUser", JSON.stringify(data));
      } else {
        currentUserDiv.textContent = data.message;
        logoutButton.hidden = true;
        loginButton.hidden = false;

        localStorage.removeItem("loggedInUser");
      }
    })
    .catch((error) => {
      console.error(error);
      currentUserDiv.textContent = "Guest";
      logoutButton.hidden = true;
    });
}

updateLoginStatus();

loginButton.addEventListener("click", () => {
  fetch("/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      username: usernameInput.value,
      password: passwordInput.value,
    }),
  }).then((response) => {
    console.log("response login: ", response);
    messageDiv.textContent = "";
    if (response.status === 400) {
      messageDiv.textContent = "This account does not seem to exist";
    } else if (response.status === 200) {
      messageDiv.textContent = "Welcome back " + usernameInput.value + "!";
      usernameInput.value = "";
      passwordInput.value = "";
      updateLoginStatus();

      //   window.location.href = "reviewThread.html";
    }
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
    messageDiv.textContent = "";
    logoutButton.hidden = true;
    loginButton.hidden = false;
  });
});
