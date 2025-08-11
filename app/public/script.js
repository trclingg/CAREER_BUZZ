let currentUserDiv = document.getElementById("currentUser");
let logoutButton = document.getElementById("logout");
let loginButton = document.getElementById("login");
let createAccountButton = document.getElementById("createAccount");
let companyThreadButton = document.getElementById("companyThread");




fetch("/current-user", { credentials: "include" })
  .then((response) => response.json())
  .then((data) => {
    if (data.loggedIn) {
      currentUserDiv.textContent = `@${data.username}`;
      logoutButton.hidden = false;
      loginButton.hidden = true;
      createAccountButton.hidden = true;
      // companyThreadButton.hidden = false;

      if (companyThreadButton) {
        companyThreadButton.hidden = false;
      }

      // Dynamically populate the user_id field for the review form
      const userIdField = document.getElementById("user_id");
      if (userIdField) {
        userIdField.value = data.user_id; // Add the user_id value to the hidden input field
      }

      const userIdFieldReply = document.getElementById("user_id_reply");
      if (userIdFieldReply) {
        userIdFieldReply.value = data.user_id; // Populate user_id for reply form
      }

      const userIdFieldReaction = document.getElementById("user_id_reaction");
      if (userIdFieldReaction) {
        userIdFieldReaction.value = data.user_id; // Populate user_id for reactions
      }


    } else {
      currentUserDiv.textContent = data.message || "Please log in first.";
      logoutButton.hidden = true;
      loginButton.hidden = false;
      createAccountButton.hidden = false;
      //companyThreadButton.hidden = true;

      if (companyThreadButton) {
        companyThreadButton.hidden = true;
      }
    }
  })
  .catch((error) => {
    console.error("Error fetching current user:", error);
    currentUserDiv.textContent = "Cannot check login status";
    logoutButton.hidden = true;

    if (companyThreadButton) {
      companyThreadButton.hidden = true;
    }
  });

logoutButton.addEventListener("click", () => {
  fetch("/logout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
  }).then((response) => {
    currentUserDiv.textContent = "Guest";
    logoutButton.hidden = true;
    loginButton.hidden = false;
    createAccountButton.hidden = false;
  

    if (companyThreadButton) {
      companyThreadButton.hidden = true;
    }

    const userIdField = document.getElementById("user_id");
    if (userIdField) {
      userIdField.value = ""; // Reset the user_id field to empty
    }
  });

});


