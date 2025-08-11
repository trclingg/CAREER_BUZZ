const pg = require("pg");
const express = require("express");
let argon2 = require("argon2"); // or bcrypt, whatever
let cookieParser = require("cookie-parser");
let crypto = require("crypto");

const app = express();

const port = 3000;
const hostname = "localhost";

const env = require("../env.json");
const Pool = pg.Pool;
const pool = new Pool(env);
pool.connect().then(function () {
  console.log(`Connected to database ${env.database}`);
});

app.use(express.static("public"));

app.use(express.json());
app.use(cookieParser());

let tokenStorage = {};
let globalUserId;

// return a random 32 byte string
function makeToken() {
  return crypto.randomBytes(32).toString("hex");
}

let cookieOptions = {
  httpOnly: true, // client-side JS can't access this cookie; important to mitigate cross-site scripting attack damage
  secure: true, // cookie will only be sent over HTTPS connections (and localhost); important so that traffic sniffers can't see it even if our user tried to use an HTTP version of our site, if we supported that
  sameSite: "strict", // browser will only include this cookie on requests to this domain, not other domains; important to prevent cross-site request forgery attacks
};

function validateLogin(body) {
  if (!body.hasOwnProperty("username") && !body.hasOwnProperty("password")) {
    return false;
  } else {
    if (
      typeof body.username === "string" &&
      typeof body.password === "string"
    ) {
      return true;
    }
  }
  return false;
}

app.post("/create", async (req, res) => {
  let { body } = req;

  //validate body is correct shape and type
  if (!validateLogin(body)) {
    return res.sendStatus(400); // TODO
  }

  let { username, password } = body;
  console.log(username, password);

  //check username doesn't already exist
  const takenUsername = await pool.query(
    `SELECT * FROM users WHERE username = $1`,
    [username]
  );

  if (takenUsername.rows.length > 0) {
    return res.status(400).json({ message: "This username is taken" });
  }

  // validate username/password meet requirements
  if (
    !(
      username.length > 0 &&
      username.length <= 15 &&
      password.length > 0 &&
      password.length <= 25
    )
  ) {
    return res
      .status(400)
      .json("Username or passowrd does not meet requirements");
  }

  let hash;
  try {
    hash = await argon2.hash(password);
  } catch (error) {
    console.log("HASH FAILED", error);
    return res.sendStatus(500); // TODO
  }

  console.log(hash); // just for debugging
  try {
    await pool.query("INSERT INTO users (username, password) VALUES ($1, $2)", [
      username,
      hash,
    ]);
  } catch (error) {
    console.log("INSERT FAILED", error);
    return res.sendStatus(500); // TODO
  }

  // get userID
  try {
    user_id = await pool.query(
      "SELECT user_id FROM users WHERE username = $1",
      [username]
    );
  } catch (error) {
    console.log("SELECT user_id FAILED", error);
    return res.sendStatus(500); // TODO
  }

  // TODO automatically log people in when they create account, because why not?
  let token = makeToken();
  tokenStorage[token] = {
    username: username,
    user_id: user_id.rows[0].user_id,
  };
  res.cookie("token", token, cookieOptions);

  return res.status(200).send(); // TODO
});

app.post("/login", async (req, res) => {
  let { body } = req;
  // TODO validate body is correct shape and type
  if (!validateLogin(body)) {
    return res.sendStatus(400); // TODO
  }
  let { username, password } = body;

  let result;
  try {
    result = await pool.query(
      "SELECT password, username, user_id FROM users WHERE username = $1",
      [username]
    );
  } catch (error) {
    console.log("SELECT FAILED", error);
    return res.sendStatus(500); // TODO
  }

  // username doesn't exist
  if (result.rows.length === 0) {
    return res.sendStatus(400); // TODO
  }
  let hash = result.rows[0].password;
  let user_id_db = result.rows[0].user_id;
  let username_db = result.rows[0].username;
  console.log(username, password, hash);

  let verifyResult;
  try {
    verifyResult = await argon2.verify(hash, password);
  } catch (error) {
    console.log("VERIFY FAILED", error);
    return res.sendStatus(500); // TODO
  }

  // password didn't match
  console.log(verifyResult);
  if (!verifyResult) {
    console.log("Credentials didn't match");
    return res.sendStatus(400); // TODO
  }

  // generate login token, save in cookie
  let token = makeToken();
  console.log("Generated token", token);
  tokenStorage[token] = { username: username_db, user_id: user_id_db };
  return res.cookie("token", token, cookieOptions).send(); // TODO
});

/* middleware; check if login token in token storage, if not, 403 response */
let authorize = (req, res, next) => {
  let { token } = req.cookies;
  console.log(token, tokenStorage);
  if (token === undefined || !tokenStorage.hasOwnProperty(token)) {
    return res.sendStatus(403); // TODO
  }
  next();
};

app.post("/logout", (req, res) => {
  let { token } = req.cookies;

  if (token === undefined) {
    console.log("Already logged out");
    return res.sendStatus(400); // TODO
  }

  if (!tokenStorage.hasOwnProperty(token)) {
    console.log("Token doesn't exist");
    return res.sendStatus(400); // TODO
  }

  globalUserId = "";
  console.log("Before", tokenStorage);
  delete tokenStorage[token];
  console.log("Deleted", tokenStorage);

  return res.clearCookie("token", cookieOptions).send();
});

app.get("/public", (req, res) => {
  return res.send("A public message\n");
});

// authorize middleware will be called before request handler
// authorize will only pass control to this request handler if the user passes authorization
app.get("/private", authorize, (req, res) => {
  return res.send("A private message\n");
});

app.get("/current-user", (req, res) => {
  let { token } = req.cookies;

  if (!token || !tokenStorage.hasOwnProperty(token)) {
    return res.status(200).json({ loggedIn: false, message: "Guest" });
  }

  let { username, user_id } = tokenStorage[token];
  globalUserId = user_id;
  return res
    .status(200)
    .json({ loggedIn: true, username: username, user_id: user_id });
});

app.get("/usernameFromId", async (req, res) => {
  const { user_id } = req.query;
  const filterQuery = `SELECT username FROM users WHERE user_id = $1`;

  try {
    const result = await pool.query(filterQuery, [user_id]);
    if (result.rows.length > 0) {
      res.json(result.rows[0]); // Respond with the username
    } else {
      res.status(404).send("User not found");
    }
  } catch (err) {
    console.error(err.stack);
    res.status(500).send("Internal Server Error");
  }
});

//Code for review thread
app.post("/review", async (req, res) => {
  console.log(req.body + "review body");
  const { user_id, jobposting_id, user_text, rate } = req.body;
  console.log("user id: ", user_id);
  const validateQuery = `SELECT jobposting_id FROM jobthread WHERE jobposting_id = $1`;

  try {
    const validationResult = await pool.query(validateQuery, [jobposting_id]);
    console.log("The validation result", validationResult.rows);
    console.log(
      "Validation result. rows. length: " + validationResult.rows.length
    );
    if (!user_id) {
      return res.status(401).json({ error: "Unauthorized. Please log in." });
    }
    if (validationResult.rows.length === 0) {
      // If no matching jobposting_id is found, return an error
      return res.status(400).send("Insert a valid job ID.");
    }
  } catch (error) {
    console.error(error.stack);
    return res.status(500).send("Internal Server Error");
  }

  const query = `
    INSERT INTO reviewthread (user_id, jobposting_id, user_text, rate, total_reactions)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *;
  `;
  console.log("after query");
  pool
    .query(query, [user_id, jobposting_id, user_text, rate, 0])
    .then((result) => {
      console.log("result.rows[0]: ", result.rows[0]);
      res.json(result.rows[0]);
    })
    .catch((err) => {
      console.error(err.stack);
      res.status(500).send("Internal Server Error");
    });
  console.log("after insert");
});

//added code to fetches reviews, replies & user reactions
app.get("/review", async (req, res) => {
  const reviewList = await pool.query(
    "SELECT user_id, jobposting_id, review_id, date_created, user_text, rate, total_reactions FROM reviewthread"
  );

  res.json(reviewList.rows);
});

app.post("/reply", async (req, res) => {
  const { review_id, user_id, reply } = req.body;

  if (!user_id) {
    return res.status(401);
  }

  if (!reply) {
    return res.status(400).send("Reply field required");
  }

  const query = `
    INSERT INTO replies (user_id, review_id, reply, total_reactions)
    VALUES ($1, $2, $3, $4)
    RETURNING *;
    `;

  pool
    .query(query, [user_id, review_id, reply, 0])
    .then((result) => {
      res.json(result.rows[0]);
    })
    .catch((err) => {
      console.error(err.stack);
      res.status(500).send("Internal Server Error in post reply");
    });
});

app.get("/reply", async (req, res) => {
  const replyList = await pool.query(
    "SELECT user_id, review_id, reply_id, date_created, reply, total_reactions FROM replies"
  );

  res.json(replyList.rows);
});
//DO NOT DELETE DURING MERGE OR EDIT DURING MERGE
//USER REACTIONS - POST
app.post("/user_reaction", async (req, res) => {
  const { review_id, user_id, reply_id, reaction_type } = req.body;

  // Validate IDs and Reaction Type
  const reviewId = review_id ? parseInt(review_id, 10) : null;
  const replyId = reply_id ? parseInt(reply_id, 10) : null;

  if ((review_id && isNaN(reviewId)) || (reply_id && isNaN(replyId))) {
    return res.status(400).send("Invalid review_id or reply_id.");
  }

  if (!user_id) {
    return res.status(400).send("User ID is required.");
  }

  if (!reaction_type || !["like", "dislike"].includes(reaction_type)) {
    return res.status(400).send("Invalid reaction type.");
  }

  try {
    // Validate existence of review_id or reply_id
    if (reviewId) {
      const validateReviewQuery = `
        SELECT review_id FROM reviewthread WHERE review_id = $1
      `;
      const reviewResult = await pool.query(validateReviewQuery, [reviewId]);
      if (reviewResult.rows.length === 0) {
        return res.status(404).send("Review ID not found.");
      }
    }

    if (replyId) {
      const validateReplyQuery = `
        SELECT reply_id FROM replies WHERE reply_id = $1
      `;
      const replyResult = await pool.query(validateReplyQuery, [replyId]);
      if (replyResult.rows.length === 0) {
        return res.status(404).send("Reply ID not found.");
      }
    }

    // Check if the reaction already exists
    const checkReactionQuery = `
      SELECT * FROM user_reactions
      WHERE review_id = $1 AND (reply_id = $2 OR $2 IS NULL) AND user_id = $3 AND reaction_type = $4 AND is_deleted = false;
    `;
    const checkResult = await pool.query(checkReactionQuery, [
      reviewId,
      replyId,
      user_id,
      reaction_type,
    ]);

    // Insert new reaction
    const insertReactionQuery = `
      INSERT INTO user_reactions (review_id, reply_id, user_id, reaction_type)
      VALUES ($1, $2, $3, $4)
      RETURNING *;
    `;
    const result = await pool.query(insertReactionQuery, [
      reviewId,
      replyId,
      user_id,
      reaction_type,
    ]);

    if (reviewId === null) {
      const getTotalReactions = `
        SELECT total_reactions
        FROM replies
        WHERE reply_id = $1
      `;
      let reaction_type_int = await pool.query(getTotalReactions, [reply_id]);
      console.log(
        "reaction type int: ",
        reaction_type_int.rows[0].total_reactions
      );

      if (reaction_type_int.rows.length === 0) {
        return res.status(404).send("Reaction type not found.");
      }

      reaction_type_int = reaction_type_int.rows[0].total_reactions;
      if (reaction_type === "like") {
        reaction_type_int += 1;
      } else {
        reaction_type_int -= 1;
      }

      const updateTotalReactionsQuery = `
        UPDATE replies
        SET total_reactions = $1
        WHERE reply_id = $2
        RETURNING *;
      `;
      const { rows: updatedReactions } = await pool.query(
        updateTotalReactionsQuery,
        [reaction_type_int, replyId]
      );
      result.rows[0].total_reactions = reaction_type_int;
    } else {
      const getTotalReactions = `
        SELECT total_reactions
        FROM reviewthread
        WHERE review_id = $1
      `;
      let reaction_type_int = await pool.query(getTotalReactions, [reviewId]);
      console.log(
        "reaction type int: ",
        reaction_type_int.rows[0].total_reactions
      );

      if (reaction_type_int.rows.length === 0) {
        return res.status(404).send("Reaction type not found.");
      }

      reaction_type_int = reaction_type_int.rows[0].total_reactions;
      if (reaction_type === "like") {
        reaction_type_int += 1;
      } else {
        reaction_type_int -= 1;
      }

      const updateTotalReactionsQuery = `
        UPDATE reviewthread
        SET total_reactions = $1
        WHERE review_id = $2
        RETURNING *;
      `;
      const { rows: updatedReactions } = await pool.query(
        updateTotalReactionsQuery,
        [reaction_type_int, reviewId]
      );

      result.rows[0].total_reactions = reaction_type_int;
    }
    console.log("reaction Sending back: ",result.rows, result.rows[0] )
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Error handling user reaction:", error.stack);
    res.status(500).send("Internal Server Error");
  }
});
//DO NOT DELETE DURING MERGE OR EDIT DURING MERGE

//JOB POSTING

app.get("/jobposting", async (req, res) => {
  const jobList = await pool.query(
    "SELECT user_id, company_name, department, job_title, jobposting_id, job_type, job_location, is_active, job_description, job_link, posted_date, average_rating FROM jobthread"
  );
  res.json(jobList.rows);
});

app.post("/jobposting", (req, res) => {
  const {
    user_id,
    company_id,
    company_name,
    department,
    job_title,
    job_type,
    job_location,
    job_description,
    job_link,
    // rate,
  } = req.body;
  if (!user_id) {
    return res.status(401);
  }
  // Ensure all required fields are provided
  if (
    !user_id ||
    !company_name ||
    !company_id ||
    !job_title ||
    !job_location ||
    !job_description ||
    !job_link
  ) {
    return res.status(400).send("All fields are required");
  }

  const query = `
    INSERT INTO jobthread (user_id, company_id, company_name, department, job_title, job_type, job_location, job_description, job_link, posted_date, updated_date)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_DATE, CURRENT_DATE)
    RETURNING *;
  `;

  pool
    .query(query, [
      user_id,
      company_id,
      company_name,
      department,
      job_title,
      job_type,
      job_location,
      job_description,
      job_link,
    ])
    .then((result) => {
      res.json(result.rows[0]);
    })
    .catch((err) => {
      console.error(err.stack);
      res.status(500).send("Internal Server Error");
    });
});

app.post("/jobpostingRate", async (req, res) => {
  const { jobposting_id } = req.body;

  if (!jobposting_id) {
    return res.status(400).json({ error: "jobposting_id is required." });
  }

  try {
    // Fetch reviews for the given jobposting_id
    const reviewQuery = `
      SELECT rate FROM reviewthread WHERE jobposting_id = $1;
    `;
    const { rows: reviews } = await pool.query(reviewQuery, [jobposting_id]);

    // If no reviews are found, return 404
    if (reviews.length === 0) {
      return res
        .status(404)
        .json({ error: "No reviews found for the given jobposting_id." });
    }

    // Calculate the average rating
    const rates = reviews.map((review) => review.rate);
    const totalReviews = rates.length;
    const averageRate =
      rates.reduce((sum, rate) => sum + rate, 0) / totalReviews;

    // Update the average_rating in the jobthread table
    const updateQuery = `
      UPDATE jobthread 
      SET average_rating = $1 
      WHERE jobposting_id = $2 
      RETURNING *;
    `;
    const { rows: updatedRows } = await pool.query(updateQuery, [
      averageRate,
      jobposting_id,
    ]);

    // If no rows are updated, return a 404
    if (updatedRows.length === 0) {
      return res.status(404).json({ error: "Jobposting not found." });
    }

    // Respond with the updated job posting
    res.status(200).json({
      message: "Average rating updated successfully.",
      average_rating: averageRate,
      jobposting: updatedRows[0],
    });
  } catch (error) {
    console.error("Error in /jobpostingRate:", error.stack);
    res.status(500).json({ error: "Internal Server Error." });
  }
});

app.get("/companylist", async (req, res) => {
  const companyList = await pool.query(
    "SELECT company_id, company_name FROM companythread"
  );
  res.json(
    companyList.rows.map((company) => ({
      [company["company_id"]]: company["company_name"],
    }))
  );
});

app.get("/companies", async (req, res) => {
  const companyList = await pool.query(
    `SELECT 
        company_id,
        company_name,
        company_headquarter,
        company_founded_year,
        company_overall_rating,
        company_description,
        company_logo_url,
        company_date_created,
        company_date_updated
       FROM companythread`
  );
  console.log("Company list rows:", companyList.rows);
  res.json(companyList.rows);
});

app.post("/companythread", async (req, res) => {
  const {
    user_id,
    company_name,
    company_headquarter,
    company_founded_year,
    company_description,
    company_logo_url,
  } = req.body;

  // validates user input to company thread
  if (
    !company_name ||
    !company_headquarter ||
    !company_founded_year ||
    !company_description
  ) {
    return res
      .status(400)
      .json({ error: "All required fields must be filled out" });
  }

  // validates company thread already exists
  const companyExist = await pool.query(
    "SELECT company_name FROM companythread WHERE company_name = $1",
    [company_name]
  );
  if (companyExist.rows.length > 0) {
    return res
      .status(400)
      .json({ message: `The thread for ${company_name} already exists.` });
  }

  const query = `
      INSERT INTO companythread (user_id, company_name, company_headquarter, company_founded_year, company_description, company_logo_url, company_date_created, company_date_updated)
      VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING *;
  `;

  pool
    .query(query, [
      user_id,
      company_name,
      company_headquarter,
      company_founded_year,
      // company_overall_rating,
      company_description,
      company_logo_url,
    ])
    .then((result) => {
      res.json(result.rows[0]);
    })
    .catch((err) => {
      console.error(err.stack);
      res.status(500).json({ error: "Internal Server Error" });
    });
});

app.listen(port, hostname, () => {
  console.log(`Listening at: http://${hostname}:${port}`);
});
