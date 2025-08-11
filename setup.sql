-- Drop the existing database if it exists and create a new one
DROP DATABASE IF EXISTS careerbuzz;
CREATE DATABASE careerbuzz;
\c careerbuzz

DROP TABLE IF EXISTS user_reactions, replies, reviewthread, jobthread, companythread, users;


CREATE TABLE users (
	user_id SERIAL PRIMARY KEY,
	username VARCHAR(15),
	password VARCHAR(255)
	);

CREATE TABLE companythread (
    user_id INTEGER REFERENCES users(user_id), 
    company_id SERIAL PRIMARY KEY,
    company_name VARCHAR(50) UNIQUE,
    company_headquarter VARCHAR(100),
    company_founded_year INTEGER,
    company_overall_rating NUMERIC(2, 1) CHECK (company_overall_rating <= 5),
    company_description TEXT,
	company_logo_url VARCHAR(10000),
    company_date_created TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    company_date_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE jobthread (
	user_id INTEGER REFERENCES users(user_id), 
    company_id INTEGER REFERENCES companythread(company_id),
    jobposting_id SERIAL PRIMARY KEY,
    company_name VARCHAR(100), 
    department VARCHAR(50),
    job_title VARCHAR(100),
    job_type VARCHAR(50),
    job_location VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE, 
    job_description TEXT,  
    job_link VARCHAR(1000),
    posted_date DATE DEFAULT CURRENT_DATE, 
    updated_date DATE DEFAULT CURRENT_DATE,  
    average_rating NUMERIC(2, 1) CHECK (average_rating <= 5)
	);


CREATE TABLE reviewthread (
	user_id INTEGER REFERENCES users(user_id),  
	jobposting_id INTEGER REFERENCES jobthread(jobposting_id),     
	review_id SERIAL PRIMARY KEY,    
	date_created TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	user_text VARCHAR(1000),                      
	rate INTEGER,
	total_reactions INTEGER 
);


-- Create replies table
CREATE TABLE replies (
	user_id INTEGER REFERENCES users(user_id),
	review_id INTEGER REFERENCES reviewthread(review_id),
    reply_id SERIAL PRIMARY KEY,                 
    date_created TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	reply VARCHAR(1000),
	total_reactions INTEGER
);

-- Create user reactions (Likes / Dislikes) table: Each thread will have
CREATE TABLE user_reactions (
	user_id INTEGER REFERENCES users(user_id),
	review_id INTEGER REFERENCES reviewthread(review_id), 
	reply_id INTEGER REFERENCES replies(reply_id),
    user_reaction_id SERIAL PRIMARY KEY,              
	reaction_type VARCHAR(10),
    is_deleted BOOLEAN DEFAULT FALSE,

    date_created TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT unique_reaction_per_user UNIQUE (review_id, reply_id, user_id)
);


