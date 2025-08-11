// Form submission for job posting
let jobPostingButton = document.getElementById("jobPostingForm");
let companyNameDatalist = document.getElementById("company_name");
let companySearchInput = document.getElementById("company_search");
let companyList;
let company_name;
let company_id;

function renderDropdown() {
  companyList.forEach((item) => {
    // console.log("item: ", item);
    const id = Object.keys(item)[0];
    const company = item[id];
    const option = document.createElement("option");
    // option.value = id;
    option.text = company;

    companyNameDatalist.appendChild(option);
  });
}

companySearchInput.addEventListener("input", (event) => {
  const userInput = event.target.value;
  // console.log("User selected: ", userInput);

  // Optional: Validate the input against the companyList
  const isValid = companyList.some(
    (item) => Object.values(item)[0].toLowerCase() === userInput.toLowerCase()
  );

  if (isValid) {
    company_name = userInput;
    const match = companyList.find(
      (item) =>
        Object.values(item)[0].toLowerCase() === company_name.toLowerCase()
    );

    if (match) {
      company_id = Object.keys(match)[0]; // Retrieve the key (ID)
      console.log("Selected company ID:", company_id);
    } else {
      console.log("No matching company found.");
    }
    console.log("Valid selection!");
  } else {
    company_name = undefined;
    console.log("Invalid selection!");
  }
});

fetch("/companylist")
  .then((response) => {
    return response.json();
  })
  .then((data) => {
    companyList = data;
    renderDropdown();
  });

jobPostingButton.addEventListener("submit", async function (event) {
  event.preventDefault();
  // console.log("Passed here: 1");

  let user_id;
  fetch("/current-user", { credentials: "include" })
    .then((response) => {
      return response.json();
    })
    .then((userData) => {
      if (userData.loggedIn) {
        user_id = userData.user_id;
        console.log("userid for job posting: ", user_id);
      } else {
        alert("Please log in");
      }
      if (company_id == null) {
        alert("Please make sure company exists in the system.");
      }

      console.log("user selected: ");
      const department = document.getElementById("department").value;
      const job_title = document.getElementById("job_title").value;
      const job_type = document.getElementById("job_type").value;
      const job_location = document.getElementById("job_location").value;
      const job_description = document.getElementById("job_description").value;
      const job_link = document.getElementById("job_link").value;

      const data = {
        user_id,
        company_id,
        company_name,
        department,
        job_title,
        job_type,
        job_location,
        job_description,
        job_link,
      };
      console.log("submit data from client:", data);

      fetch("/jobposting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
        .then((response) => {
          if (response.status == 401) {
            alert("Please log in to post a job.");
          } else if (response.status == 400) {
            alert("Please fill all the field");
          }
          return response.json();
        })
        .then((result) => {
          console.log("Job posting added: " + JSON.stringify(result));
          document.getElementById("department").value = "";
          document.getElementById("job_title").value = "";
          document.getElementById("job_type").value = "";
          document.getElementById("job_location").value = "";
          document.getElementById("job_description").value = "";
          document.getElementById("job_link").value = "";
          // fetchJobs();
        })
        .catch((error) => {
          console.log("Error: ", error);
        });
    })
    .catch((error) => {
      console.error(error);
    });
});

let currentUser;
function getCurrentUser() {
  return fetch("/current-user", { credentials: "include" })
    .then((response) => response.json())
    .then((data) => {
      if (data.loggedIn) {
        currentUser = data.user_id;
        //DO NOT DELETE DURING MERGE
        //populate the hidden input with the user_id
        const userIdInput = document.getElementById("user_id");
        if (userIdInput) {
          userIdInput.value = currentUser;
        }
        //DO NOT DELETE DURING MERGE
      } else {
        currentUser = undefined;
      }
    })
    .catch((error) => {
      console.error("Error fetching user data:", error);
      currentUser = undefined;
    });
}

// const fetchJobs = () =>
//   fetch("/jobposting")
//     .then((response) => response.json())
//     .then((jobs) => {
//       const jobContainer = document.getElementById("jobPostingDisplay");
//       jobContainer.innerHTML = "";
//       const reversedJobs = jobs.reverse();

//       reversedJobs.forEach((job) => {
//         console.log("job data: ", job);

//         const jobCard = document.createElement("div");
//         jobCard.classList.add("card");
//         jobCard.style.border = "1px solid black";
//         jobCard.style.width = "500px";

//         jobCard.innerHTML = `
//           <h2>${job.job_title} (${job.job_type})</h2>
//           <p><strong>Company:</strong> ${job.company_name}</p>
//           <p><strong>Department:</strong> ${job.department}</p>
//           <p><strong>Location:</strong> ${job.job_location}</p>
//           <p><strong>Posted Date:</strong> ${new Date(
//             job.posted_date
//           ).toLocaleDateString()}</p>
//           <p>${job.job_description}</p>
//           <p><strong>Rating:</strong> ${job.average_rating}</p>
//           <a href="${
//             job.job_link
//           }" target="_blank" class="job-link">Apply Here</a>
//         `;

//         // review/review section
//         const reviewSection = document.createElement("div");

//         const reviewInput = document.createElement("input");
//         reviewInput.classList.add("user-review");
//         reviewInput.type = "text";
//         reviewInput.placeholder = "Add review here";
//         reviewSection.appendChild(reviewInput);

//         const rateInput = document.createElement("input");
//         rateInput.classList.add("review-rate");
//         rateInput.type = "number";
//         rateInput.placeholder = "1-5";
//         rateInput.min = "1";
//         rateInput.max = "5";
//         rateInput.required = true;
//         rateInput.style.width = "35px"; // Adjust width
//         reviewSection.appendChild(rateInput);

//         const reviewButton = document.createElement("button");
//         reviewButton.classList.add("review-button");
//         reviewButton.textContent = "review";
//         reviewSection.appendChild(reviewButton);

//         jobCard.appendChild(reviewSection);

//         jobContainer.appendChild(jobCard);

//         reviewButton.addEventListener("click", async () => {
//           await getCurrentUser();

//           if (!currentUser) {
//             alert("Must be logged in to review");
//             return;
//           }

//           const reviewText = reviewInput.value;
//           const rateValue = rateInput.value;

//           if (!reviewText) {
//             alert("Review cannot be empty.");
//             return;
//           }

//           if (!rateValue) {
//             alert("Rate cannot be empty.");
//             return;
//           }

//           if (rateValue < 1 || rateValue > 5) {
//             alert("Rate must be between 1 and 5.");
//             return;
//           }

//           const reviewData = {
//             user_id: currentUser,
//             jobposting_id: job.jobposting_id,
//             user_text: reviewText,
//             rate: rateValue,
//           };

//           fetch("/review", {
//             method: "POST",
//             headers: { "Content-Type": "application/json" },
//             body: JSON.stringify(reviewData),
//           })
//             .then((response) => {
//               if (response.status == 401) {
//                 alert("Please log in to review.");
//               }
//               return response.json();
//             })
//             .then((result) => {
//               alert("Review added: " + JSON.stringify(result));
//               reviewInput.value = "";
//               rateInput.value = "";
//             })
//             .catch((error) => {
//               console.log("Error: ", error);
//             });
//         });
//       });
//       fetchReviews();
//     })
//     .catch((error) => {
//       console.log(error);
//     });

// fetchJobs();

// const fetchReviews = () => {
//   fetch("/review")
//     .then((response) => response.json())
//     .then((reviews) => {
//       const reviewsContainer = document.getElementById("reviewsDisplay");
//       reviewsContainer.innerHTML = "";
//       // let totalReviews = 0;

//       reviews.forEach((review) => {
//         const reviewCard = document.createElement("div");
//         reviewCard.classList.add("card");
//         reviewCard.style.border = "1px solid black";
//         reviewCard.style.width = "400px";

//         // totalReviews += review.rate;

//         reviewCard.innerHTML = `
//           <p><strong>Review:</strong>${review.user_text}</p>
//           <p><strong>Rate:</strong> ${review.rate}</p>
//           <div class="reply-section" id="reply-section-${review.review_id}">
//           </div>
//         `;
//         //DO NOT DELETE DURING MERGE
//         const reactionButtons = document.createElement("div");
//         reactionButtons.classList.add("reaction-buttons");
//         reactionButtons.style.marginTop = "5px";
//         reactionButtons.innerHTML = `
//           <button class="reaction-button like-button" data-reaction-type="like" data-review-id="${review.review_id}">👍</button>
//           <p id=total-reactions>${review.total_reactions}</p>
//           <button class="reaction-button dislike-button" data-reaction-type="dislike" data-review-id="${review.review_id}">👎</button>
//         `;

//         reviewCard.appendChild(reactionButtons);
//         //DO NOT DELETE DURING MERGE
//         const replySection = document.createElement("div");

//         const replyInput = document.createElement("input");
//         replyInput.classList.add("user-reply");
//         replyInput.type = "text";
//         replyInput.placeholder = "Add reply here";
//         replySection.appendChild(replyInput);

//         const replyButton = document.createElement("button");
//         replyButton.classList.add("reply-button");
//         replyButton.textContent = "reply";
//         replySection.appendChild(replyButton);

//         reviewCard.appendChild(replySection);
//         reviewsContainer.appendChild(reviewCard);

//         // Add Reply Button Functionality
//         replyButton.addEventListener("click", async () => {
//           await getCurrentUser();

//           if (!currentUser) {
//             alert("Must be logged in to reply");
//             return;
//           }

//           const replyText = replyInput.value;
//           if (!replyText) {
//             alert("Reply cannot be empty.");
//             return;
//           }

//           const replyData = {
//             user_id: currentUser,
//             review_id: review.review_id,
//             reply: replyText,
//           };

//           fetch("/reply", {
//             method: "POST",
//             headers: { "Content-Type": "application/json" },
//             body: JSON.stringify(replyData),
//           })
//             .then((response) => {
//               if (response.status === 401) {
//                 alert("Please log in to reply.");
//                 return null;
//               }
//               return response.json();
//             })
//             .then((newReply) => {
//               if (newReply) {
//                 alert("Reply added!");
//                 replyInput.value = "";

//                 // Add the new reply dynamically
//                 const replyCard = document.createElement("div");
//                 replyCard.classList.add("card");
//                 replyCard.style.border = "1px dashed gray";
//                 replyCard.style.margin = "10px";
//                 replyCard.style.padding = "5px";

//                 //DO NOT DELETE DURING MERGE
//                 replyCard.innerHTML = `
//                   <p><strong>User:</strong> ${newReply.user_id}</p>
//                   <p><strong>Reply:</strong> ${newReply.reply}</p>
//                   <div class="reaction-buttons">
//                     <button class="reaction-button like-button" data-reaction-type="like" data-reply-id="${newReply.reply_id}">👍</button>
//                     <p id=total-reactions>${new_reply.total_reactions}</p>
//                     <button class="reaction-button dislike-button" data-reaction-type="dislike" data-reply-id="${newReply.reply_id}">👎</button>
//                   </div>
//                 `;
//                 //DO NOT DELETE DURING MERGE

//                 const replySection = document.getElementById(
//                   `reply-section-${review.review_id}`
//                 );

//                 if (replySection) {
//                   replySection.appendChild(replyCard);
//                 }
//               }
//             })
//             .catch((error) => {
//               console.log("Error: ", error);
//             });
//         });
//       });
//       fetchReplies();
//     })
//     .catch((error) => {
//       console.log(error);
//     });
// };

// const fetchReplies = () => {
//   fetch("/reply")
//     .then((response) => response.json())
//     .then((replies) => {
//       replies.forEach((reply) => {
//         const replySection = document.getElementById(
//           `reply-section-${reply.review_id}`
//         );

//         if (replySection) {
//           const replyCard = document.createElement("div");
//           replyCard.classList.add("card");
//           replyCard.style.border = "1px dashed gray";
//           replyCard.style.margin = "10px";
//           replyCard.style.padding = "5px";

//           //DO NOT DELETE DURING MERGE
//           replyCard.innerHTML = `
//             <p><strong>User:</strong> ${reply.user_id}</p>
//             <p><strong>Reply:</strong> ${reply.reply}</p>
//             <div class="reaction-buttons">
//               <button class="reaction-button like-button" data-reaction-type="like" data-reply-id="${reply.reply_id}">👍</button>
//               <p id=total-reactions>${reply.total_reactions}</p>
//               <button class="reaction-button dislike-button" data-reaction-type="dislike" data-reply-id="${reply.reply_id}">👎</button>
//             </div>
//           `;
//           //DO NOT DELETE DURING MERGE

//           replySection.appendChild(replyCard);
//         }
//       });
//     })
//     .catch((error) => {
//       console.log(error);
//     });
// };
//DO NOT DELETE DURING MERGE

// document.body.addEventListener("click", async (event) => {
//   if (!event.target.classList.contains("reaction-button")) {
//     return; // Only proceed if a reaction button was clicked
//   }

//   event.preventDefault(); // Stop default action for the button

//   let user_id;

//   try {
//     // Fetch the current user data
//     const userResponse = await fetch("/current-user", {
//       credentials: "include",
//     });
//     const userData = await userResponse.json();

//     if (userData.loggedIn) {
//       user_id = userData.user_id;
//       console.log("User ID for reaction:", user_id);
//     } else {
//       alert("Please log in to react.");
//       return;
//     }
//   } catch (error) {
//     console.error("Error fetching current user:", error);
//     alert("Unable to determine user login status. Please try again.");
//     return;
//   }

//   // Extract the reaction data from the clicked button
//   const reactionType = event.target.dataset.reactionType;
//   const reviewId = event.target.dataset.reviewId
//     ? parseInt(event.target.dataset.reviewId)
//     : null;

//   const replyId = event.target.dataset.replyId
//     ? parseInt(event.target.dataset.replyId)
//     : null;

//   // Validation checks
//   if (!reactionType) {
//     alert("Reaction type is required.");
//     return;
//   }

//   if (!reviewId && !replyId) {
//     alert("Either Review ID or Reply ID is required.");
//     return;
//   }

//   console.log("Reaction Details");
//   console.log("Review ID:", reviewId);
//   console.log("Reply ID:", replyId);
//   console.log("Reaction Type:", reactionType);

//   // Construct the payload for the POST request
//   const data = {
//     user_id,
//     reaction_type: reactionType,
//     review_id: reviewId,
//     reply_id: replyId,
//   };

//   console.log("Reaction Data:", data);

//   try {
//     // Send the reaction to the server
//     const response = await fetch("/user_reaction", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify(data),
//     });

//     if (response.ok) {
//       const result = await response.json();
//       console.log("Reaction submitted successfully:", result);
//       alert("Your reaction has been recorded!");
//       let totalReactionsElement;
//       if (reviewId) {
//         totalReactionsElement = document.querySelector(
//           `.reaction-buttons .like-button[data-review-id="${reviewId}"]`
//         ).nextElementSibling;
//       } else if (replyId) {
//         totalReactionsElement = document.querySelector(
//           `.reaction-buttons .like-button[data-reply-id="${replyId}"]`
//         ).nextElementSibling;
//       }

//       if (totalReactionsElement) {
//         totalReactionsElement.textContent = result.total_reactions || 0;
//       } else {
//         console.warn("Total reactions element not found.");
//       }
//     } else {
//       const error = await response.json();
//       console.error("Error submitting reaction:", error);
//       alert("Error: " + error.message);
//     }
//   } catch (error) {
//     console.error("Error submitting reaction:", error);
//     alert(
//       "An error occurred while submitting your reaction. Please try again."
//     );
//   }
// });



async function getUsernameFromUserId(userId) {
  try {
    const response = await fetch(`/usernameFromId?user_id=${userId}`, {
      method: "GET",
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    // console.log('Username:', data.username);
    return data.username;
  } catch (error) {
    console.error("Error:", error);
    throw error;
  }
}

