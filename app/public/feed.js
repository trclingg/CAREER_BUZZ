// To access the stars
let stars = document.getElementsByClassName("star");
let tempRating;
let starTemp;
const state = {
  outputTemp: "",
};
let closestFeedTemp;

const stateProxy = new Proxy(state, {
  set(target, key, value) {
    if (key === "outputTemp" && target[key] !== value) {
      target[key] = value;
      // console.log("closest:", target.closestFeed);
      const outputElement = closestFeedTemp.querySelector("#output");
      // const outputElement = document.getElementById("output");
      if (outputElement) {
        outputElement.innerText = value;
      }
    }

    return true;
  },
});
function selectStar(n, containerId, closestFeed) {
  console.log(containerId);
  const reviewSection = document.getElementById(containerId);
  if (!reviewSection) return;

  remove(closestFeed);
  const stars = reviewSection.querySelectorAll(".star");
  console.log(reviewSection);
  stars.forEach((star) => {
    star.className = "star";
  });

  for (let i = 0; i < n; i++) {
    if (n == 1) cls = "one";
    else if (n == 2) cls = "two";
    else if (n == 3) cls = "three";
    else if (n == 4) cls = "four";
    else if (n == 5) cls = "five";
    stars[i].className = "star " + cls;
  }
  closestFeedTemp = closestFeed;
  console.log(closestFeed);
  starTemp = n;
  stateProxy.outputTemp = "You rated: " + n + "/5";
}

function remove(closestFeed) {
  let i = 0;
  const stars = closestFeed.querySelectorAll(".star");
  while (i < 5) {
    stars[i].className = "star";
    i++;
  }
}

// display on feed based on user search
function fetchSearchedJobs() {
  fetch("/jobposting")
    .then((response) => response.json())
    .then((jobs) => {
      const searchTerm = document
        .getElementById("searchBar")
        .value.toLowerCase();

      const jobContainer = document.getElementById("jobPostingDisplay");
      jobContainer.classList.add("container");
      jobContainer.innerHTML = "";
      const reversedJobs = jobs.reverse();

      const filteredJobs = reversedJobs.filter(
        (job) =>
          job.company_name.toLowerCase().includes(searchTerm) ||
          job.job_title.toLowerCase().includes(searchTerm)
      );

      filteredJobs.forEach(async (job) => {
        starTemp = 0;
        postRatingInJobThreadDb(job.jobposting_id);
        const jobCard = document.createElement("div");
        jobCard.classList.add("feed");
        const uniqueId = `job-${job.jobposting_id}`;
        const username = await getUsernameFromUserId(job.user_id);
        jobCard.innerHTML = await createJobCard(job, username, uniqueId);
        jobContainer.appendChild(jobCard);
      });

      addEventForToggleReviewComment(jobContainer);
      addEventForReviewSubmission(jobContainer);
      fetchReviews();
    })
    .catch((error) => {
      console.log(error);
    });
}

// display on feed
function fetchJobs() {
  fetch("/jobposting")
    .then((response) => response.json())
    .then((jobs) => {
      const jobContainer = document.getElementById("jobPostingDisplay");
      jobContainer.classList.add("container");
      jobContainer.innerHTML = "";
      const reversedJobs = jobs.reverse();

      reversedJobs.forEach(async (job) => {
        starTemp = 0;
        postRatingInJobThreadDb(job.jobposting_id);
        const jobCard = document.createElement("div");
        jobCard.classList.add("feed");
        const uniqueId = `job-${job.jobposting_id}`;
        const username = await getUsernameFromUserId(job.user_id);
        jobCard.innerHTML = await createJobCard(job, username, uniqueId);
        jobContainer.appendChild(jobCard);
      });

      addEventForToggleReviewComment(jobContainer);
      addEventForReviewSubmission(jobContainer);
      fetchReviews();
    })
    .catch((error) => {
      console.log(error);
    });
}

let currentUser;
function getCurrentUser() {
  return fetch("/current-user", { credentials: "include" })
    .then((response) => response.json())
    .then((data) => {
      if (data.loggedIn) {
        currentUser = data.user_id;
      } else {
        currentUser = undefined;
      }
    })
    .catch((error) => {
      console.error("Error fetching user data:", error);
      currentUser = undefined;
    });
}

let username;
function getCurrentUsername() {
  return fetch("/current-user", { credentials: "include" })
    .then((response) => response.json())
    .then((data) => {
      if (data.loggedIn) {
        username = data.username;
      } else {
        username = "unknown";
      }
    })
    .catch((error) => {
      console.error("Error fetching username:", error);
      username = "unknown";
    });
}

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

function fetchReviews() {
  fetch("/review")
    .then((response) => response.json())
    .then((reviews) => {
      reviews.forEach(async (review) => {
        const reviewSelector = `#review-section-${review.jobposting_id}`;

        // Wait for the review section to be present since reviews are not always loaded (multiple refresh)
        const reviewSection = await waitForElement(reviewSelector);
        const reviewUniqueId = `review-${review.review_id}`;
        reviewSection.innerHTML = "";

        if (!reviewSection) {
          console.error(
            `Review section for jobposting_id ${review.jobposting_id} not found.`
          );
          return;
        }

        // Create the review card
        const reviewCard = document.createElement("div");
        reviewCard.classList.add("reviewAllCard");
        reviewCard.id = `review-${review.jobposting_id}`;

        const username = await getUsernameFromUserId(review.user_id);
        reviewCard.innerHTML = await createReviewCard(
          review,
          username,
          reviewUniqueId
        );
        reviewSection.appendChild(reviewCard);
        // console.log(reviewSection);
        // addEventForToggleReplyComment(reviewSection);
        addEventForToggleReplyComment(reviewCard);
        addEventForReplySubmission(review, reviewCard);
        createReactionEventListeners(reviewCard);
        fetchReplies(); // fetch review calls fetch reply
        // addEventForReplySubmission(reviewSection);
        // fetchReplies();
      });

    })
    .catch((error) => {
      console.error("Error fetching reviews:", error);
    });
}

const fetchReplies = () => {
  fetch("/reply")
    .then((response) => response.json())
    .then((replies) => {

      replies.forEach(async (reply) => {

        let replySection = await document.getElementById(
          `reply-section-${reply.review_id}`
        );

        replySection.innerHTML = '';
        const username = await getUsernameFromUserId(reply.user_id);

        const existingReply = document.getElementById(reply.reply_id);
        if (!existingReply && replySection) {

          const replyCard = document.createElement("div");
          replyCard.innerHTML = createReplyCard(reply, username);
          replySection.appendChild(replyCard);

          // target reply card
          createReactionEventListeners(replyCard);
        }
      });


    })
    .catch((error) => {
      console.log(error);
    });
};

function createReviewCard(review, username, reviewUniqueId) {
  return `
  <div class="reviewCard">
       <div class="userDisplay">
            <p>@${username}:</p>
          </div>
          <div class="reviewDisplayCard" id="review-${review.review_id}">
            <p class="greyText">${review.user_text}</p>
            <div class="reactionDisplay">
                <div class="reactions">
                  <i class="reaction-button like-button fa fa-solid fa-arrow-up" data-review-reaction-id="${review.review_id}" data-reaction-type="like"> ${review.total_reactions}</i>
                  <i class="reaction-button dislike-button fa fa-solid fa-arrow-down" data-review-reaction-id="${review.review_id}" data-reaction-type="dislike"> </i>
                  <i data-review-id="${review.review_id
    }" class="replyCommentIcon fa-light fa fa-comment"></i>
                </div>
                <div class="starReviews">
                  <div class="stars">Rated: <span class="starReviewed"> ${"★".repeat(
      review.rate
    )}</span></div>
                </div>
          </div>
      </div>
    </div>
      ${createReplyInputCard(username, review, reviewUniqueId)}
      
  `;
  // ${createReplyInputCard(username, review, reviewUniqueId)}
}

function createReplyCard(reply, username) {
  // console.log("Username for reply display section:", username);
  // console.log("Review Id that reply belongs to:", review.review_id);
  // console.log("Review Unique Id for reply submission button:", reviewUniqueId);
  return `
      <div class="replyCard">
            <div class="userDisplay">
              <p>@${username}:</p>
            </div>
            <div class="reviewDisplayCard" id="${reply.reply_id}">
              <p class="greyText">${reply.reply}
              </p>
              <div class="reactionDisplay">
                <div class="reactions">
                  <i class="reaction-button like-button fa fa-solid fa-arrow-up " data-reply-reaction-id="${reply.reply_id}" data-reaction-type="like"> ${reply.total_reactions}</i>
                  <i class="reaction-button dislike-button fa fa-solid fa-arrow-down" data-reply-reaction-id="${reply.reply_id}" data-reaction-type="dislike"></i>
                </div>
              </div>
              
        </div>
  `;
}

function createJobCard(job, username, uniqueId) {
  return `
          <div class="jobCard" id="card-id-${job.jobposting_id}">
            <div class="userDisplay">
                <p>@${username}</p>
            </div>
             <div class="jobTitleDisplay">
                <h2>${job.job_title}</h2>
                <p>${job.job_type}</p>
            </div>
             <div class="companyDisplay">
                <p><strong>Company:</strong> ${job.company_name}</p>
                <p><strong>Department:</strong> ${job.department}</p>
            </div>
            <div class="infoDisplay">
                <p><strong>Location:</strong> ${job.job_location}</p>
                <p><strong>Posted Date:</strong> ${new Date(
    job.posted_date
  ).toLocaleDateString()}</p>
            </div>
            <p class="descriptionDisplay greyText">${job.job_description}</p>
            <div class="reactionDisplay">
                <div class="reactions">
                    
                    <i data-job-id="${job.jobposting_id
    }" class="reviewCommentIcon fa-light fa fa-comment"> 
        
                    </i>
                </div>
                <a href="${job.job_link
    }" target="_blank" class="job-link greyText"><i class="fa fa-regular fa-paper-plane"></i> Apply</a>
                <div class="rate rating-display">
                      <span class="rating-number">${job.average_rating || "0.0"
    }</span>
                      <p class="rating-text">Rating</p>
                </div>
            </div>
          </div>
                  ${createReviewInputCard(username, job, uniqueId)}
  `;
}

function createReplyInputCard(username, review, reviewUniqueId) {
  return `
 <div class ="replyAllCard" id="reply-to-${review.review_id}" style="display: none">
        <div class="reply-section " id="reply-section-${review.review_id}"></div>
        <div class="replyCard replyInputCard">
            <div class="replyInputSection" id="value-${reviewUniqueId}">
              <textarea class="user-review reply-text greyText" placeholder="Reply here" rows="1"></textarea>
            </div>
            <button class="reply-button" data-review-id="${reviewUniqueId}">Submit</button>
          </div>
      </div>
 `;
}

function createReviewInputCard(username, job, uniqueId) {
  return ` <div class ="reviewCards" id="${uniqueId}"  style="display: none">
                      <div class="review-section" id="review-section-${job.jobposting_id}"><span class="loadingText"></span></div>
                        
                      <div class="reviewInputCard" >
                        <div class="reviewInputSection " > 

                            <textarea class="user-review review-text greyText" placeholder="Write review here" rows="2"></textarea>
                    
                            <div class="starbox starReviews starInput">
                                <div class="stars">
                                  <span onclick="selectStar(1,'${uniqueId}', this.closest('.feed'))" class="star star1">★
                                  </span>
                                  <span onclick="selectStar(2,'${uniqueId}', this.closest('.feed'))" class="star star2">★
                                  </span>
                                  <span onclick="selectStar(3,'${uniqueId}',  this.closest('.feed'))" class="star star3">★
                                  </span>
                                  <span onclick="selectStar(4,'${uniqueId}', this.closest('.feed'))" class="star star4">★
                                  </span>
                                  <span onclick="selectStar(5,'${uniqueId}',  this.closest('.feed'))" class="star star5">★
                                  </span>
                                </div>
                                <p id="output" style="text-align: end;">
                                      You rated: 0/5
                                 </p>
                                <div  style="display: none;" id="starOutput"></div>
                            </div>
                        </div>
                        <button class="review-button" data-job-id="${uniqueId}">Rate job</button>  
                      </div>
                  </div>     `;
}

function addEventForToggleReviewComment(jobContainer) {
  jobContainer.addEventListener("click", async (event) => {
    // Toggle visibility when clicking the comment icon
    if (event.target.classList.contains("reviewCommentIcon")) {
      const jobId = event.target.getAttribute("data-job-id");

      const feed = await event.target.closest(".feed");
      // console.log(feed);
      const reviewSection = feed.querySelector(`#job-${jobId}`);
      // console.log("Retrieved reviewSection:", reviewSection);
      if (reviewSection) {
        reviewSection.style.display =
          reviewSection.style.display === "none" ? "flex" : "none";
      }
    }
  });
}

function addEventForToggleReplyComment(reviewContainer) {
  reviewContainer.addEventListener("click", async (event) => {
    // Toggle visibility when clicking the comment icon
    if (event.target.classList.contains("replyCommentIcon")) {
      const reviewId = event.target.getAttribute("data-review-id");
      const feed = await event.target.closest(".feed");
      // console.log(feed);
      const replySection = feed.querySelector(`#reply-to-${reviewId}`);
      // console.log("reply section found:", replySection);

      if (replySection) {
        replySection.style.display =
          replySection.style.display === "none" ? "flex" : "none";
      }
      // alert("clicked");
    }
  });
}
function addEventForReviewSubmission(jobContainer) {
  jobContainer.addEventListener("click", async (event) => {
    if (event.target.classList.contains("review-button")) {
      // prevent retriggering for fetchsearch jobs and fetchjobs
      if (event.target.disabled) return;
      event.target.disabled = true;

      // start -- review validation for posting
      const jobId = event.target.getAttribute("data-job-id");
      const reviewSection = document.getElementById(jobId);

      const reviewTextSection = reviewSection.querySelector(".user-review.review-text");
      const reviewText = reviewTextSection.value;
      const stars = reviewSection.querySelectorAll(".star");

      let reviewRate = 0;
      // count how many stars have an additional class
      stars.forEach((star, index) => {
        if (star.classList.length > 1) {
          reviewRate = index + 1; // stars are zero-indexed, so add 1
        }
      });
      await getCurrentUser();

      if (!currentUser) {
        alert("Must be logged in to review");
        return;
      }
      // console.log(!reviewText);
      if (!reviewText || reviewRate < 1 || reviewRate > 5) {
        alert("Please provide a valid review and rate between 1 and 5.");
        return;
      }

      const reviewData = {
        user_id: currentUser,
        jobposting_id: jobId.split("-")[1],
        user_text: reviewText,
        rate: reviewRate,
      };
      // end -- review validation for posting
      try {
        // Optional: You can wait for any additional async tasks here if necessary
        await postRatingInJobThreadDb(reviewData.jobposting_id, jobId); // If this is an async call
        await postReview(event, reviewData, reviewTextSection, stars); // Post the review once everything is validated
        // await postReview(reviewData); // Post the review once everything is validated

        console.log("Review posted successfully!");
        event.target.disabled = false;
        // refetch jobposting to update the rating
        // fetchJobs();
      } catch (error) {
        console.error("Error posting review", error);
        alert("There was an error posting your review. Please try again.");
      }

    }
  });
}

function addEventForReplySubmission(review, reviewSection) {
  reviewSection.addEventListener("click", async (event) => {
    if (event.target.classList.contains("reply-button")) {
      // start -- reply validation for posting reply
      const reviewId = event.target.getAttribute("data-review-id");
      const replySection = document.getElementById(`value-${reviewId}`);

      const replyText = replySection.querySelector(".user-review.reply-text").value;
      // console.log("replyText from client validation: ",replyText);
      await getCurrentUser();

      if (!currentUser) {
        alert("Must be logged in to reply");
        return;
      }

      // const replyText = replyInput.value;
      if (!replyText) {
        alert("Reply cannot be empty.");
        return;
      }
      const replyData = {
        user_id: currentUser,
        review_id: review.review_id,
        reply: replyText,
      };

      console.log("data going be posted", replyData);
      // end -- reply validation for posting reply

      postReply(replyData, replySection.querySelector(".user-review.reply-text"));

    }
  })

}

function postReview(event, reviewData, reviewInputSection, stars) {
  fetch("/review", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(reviewData),
  })
    .then((response) => response.json())
    .then(async (result) => {
      // alert("Review added: " + JSON.stringify(result));

      // reviewSection.querySelector(".user-review.review-text").value = "";
      reviewInputSection.value = "";
      const feed = await event.target.closest(".feed");
      const outputElement = feed.querySelector("#output");
      if (outputElement) {
        outputElement.innerText = "You rated: 0/5";
      }

      await remove(feed);

      await fetchReviews();
      // fetchJobs();
    })
    .catch((error) => {
      console.log("Error: ", error);
    });
}

function postRatingInJobThreadDb(jobposting_id, jobId) {
  data = {
    jobposting_id: jobposting_id,
  };
  fetch("/jobpostingRate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })
    .then((response) => {
      if (response.status == 401) {
        alert("Please log in to post a rating.");
      } else if (response.status == 400) {
        alert("Please rate");
      }
      return response.json();
    })
    .then((result) => {
      console.log("updated job db: ", result.jobposting);
      // result.jobposting.average_rating
      tempRating = result.jobposting.average_rating;

    })
    .catch((error) => {
      console.log("Error: ", error);
    });
}

function updateRatingForSpecificJobCard(newRating, dataJobId) {
  const jobCard = document.querySelector(`card-id-${jobId.split("-")[1]}`);
  console.log("jobCard found:", jobCard);
  console.log("New rating should be:", newRating);
  if (jobCard) {
    const ratingElement = jobCard.querySelector('.rating-number');
    console.log("Going to edit this", ratingElement)
    if (ratingElement) {
      ratingElement.textContent = newRating;
    } else {
      console.error(`Rating element not found in job card with ID: ${dataJobId}`);
    }
  } else {
    console.error(`Job card not found for <i> element with ID: card-id-${jobId.split("-")[1]}`);
  }
}

function waitForElement(selector, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const interval = 100; // Check every 100ms
    const startTime = Date.now();

    const check = () => {
      const element = document.querySelector(selector);
      if (element) {
        resolve(element);
      } else if (Date.now() - startTime > timeout) {
        reject(
          new Error(`Timeout: Element with selector "${selector}" not found`)
        );
      } else {
        setTimeout(check, interval);
      }
    };

    check();
  });
}

function postReply(replyData, replyInput) {
  fetch("/reply", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(replyData),
  })
    .then((response) => {
      if (response.status === 401) {
        alert("Please log in to reply.");
        return null;
      }
      return response.json();
    })
    .then((reply) => {

      if (reply) {
        // alert("Reply added!");
        replyInput.value = "";
        // fetchJobs();
        // fetchReviews();
        fetchReplies();
      }

    })
    .catch((error) => {
      console.log("Error: ", error);
    });
}

function postReaction(reactionData) {
  fetch("/user_reaction", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(reactionData),
  })
    .then((response) => {
      if (response.status === 401) {
        alert("Please log in to reply.");
        return null;
      }
      return response.json();
    })
    .then((result) => {
      
      let totalReactionsElement;
      if (result.review_id) {
        totalReactionsElement = document.querySelector(
          `.like-button[data-review-reaction-id="${result.review_id}"]`
        );

      } else if (result.reply_id) {
        totalReactionsElement = document.querySelector(
          `.like-button[data-reply-reaction-id="${result.reply_id}"]`
        );
      }

      console.log("reaction container", totalReactionsElement);
      if (totalReactionsElement) {
        totalReactionsElement.innerHTML = result.total_reactions || 0;
      } else {
        console.warn("Total reactions element not found.");
      }
    })
    .catch((error) => {
      console.log("Error: ", error);
      console.error("Error submitting reaction:", error);
      alert(
        "An error occurred while submitting your reaction. Please try again."
      );
    });
}

async function reactionValidation(event) {
  console.log("Start validation for reaction");
  try {

    // Fetch the current user data
    const userResponse = await fetch("/current-user", {
      credentials: "include",
    });
    const userData = await userResponse.json();

    if (userData.loggedIn) {
      user_id = userData.user_id;
      console.log("User ID for reaction:", user_id);
    } else {
      alert("Please log in to react.");
      return;
    }
  } catch (error) {
    console.error("Error fetching current user:", error);
    alert("Unable to determine user login status. Please try again.");
    return;
  }


  const reactionType = event.target.dataset.reactionType;
  console.log("Target reaction type:", reactionType);
  const reviewId = event.target.dataset.reviewReactionId
    ? parseInt(event.target.dataset.reviewReactionId)
    : null;
  const replyId = event.target.dataset.replyReactionId
    ? parseInt(event.target.dataset.replyReactionId)
    : null;
  console.log("Target reaction type:", reactionType);
  console.log("Review ID:", reviewId);
  if (!reactionType) {
    alert("Reaction type is required.");
    return;
  }

  if (!reviewId && !replyId) {
    alert("Either Review ID or Reply ID is required.");
    return;
  }
  console.log("Reaction Details");
  console.log("Review ID:", reviewId);
  console.log("Reply ID:", replyId);
  console.log("Reaction Type:", reactionType);
  const reactionData = {
    user_id,
    reaction_type: reactionType,
    review_id: reviewId,
    reply_id: replyId,
  };
  return reactionData;

}

async function createReactionEventListeners(container) {
  container.addEventListener("click", async (event) => {
    if (!event.target.classList.contains("reaction-button")) {
      return; // Only proceed if a reaction button was clicked
    }
    event.preventDefault(); // Stop default action for the button
    const reactionData = await reactionValidation(event);
    postReaction(reactionData);

  });
}

fetchJobs();
