let companyFormButton = document.getElementById("companyForm");

companyFormButton.addEventListener("submit", (event) => {
  event.preventDefault();

  let user_id;
  let username;
  fetch("/current-user", { credentials: "include" })
    .then((response) => {
      return response.json();
    })
    .then((userData) => {
      console.log("data: ", userData);
      if (userData.loggedIn) {
        username = userData.username;
        user_id = userData.user_id;
        console.log("userid: ", user_id);
      }
      const company_name = document.getElementById("company_name").value;
      const company_headquarter = document.getElementById(
        "company_headquarter"
      ).value;
      const company_founded_year = document.getElementById(
        "company_founded_year"
      ).value;
      const company_description = document.getElementById(
        "company_description"
      ).value;
      const company_logo_url =
        document.getElementById("company_logo_url").value;

      if (
        !company_name ||
        !company_headquarter ||
        !company_founded_year ||
        !company_description
      ) {
        alert("All required fields must be filled out");
        return;
      } 
      else if (!user_id) {
        alert("Please log in to create a company.");
        return;
      }


      const data = {
        user_id,
        company_name,
        company_headquarter,
        company_founded_year,
        company_description,
        company_logo_url,
      };

      console.log(data);

      fetch("/companythread", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
        .then((response) => {
          if (response.status == 401) {
            alert("Please log in to post a job.");
          }
          if (response.status === 400) {
            return response.json().then((data) => {
              alert("Error: " + data.message);
              throw new Error(data.message);
            });
          }
          return response.json();
        })
        .then((result) => {
          console.log("Company added successfully: " + JSON.stringify(result));
          document.getElementById("company_name").value = "";
          document.getElementById("company_headquarter").value = "";
          document.getElementById("company_founded_year").value = "";
          document.getElementById("company_description").value = "";
          document.getElementById("company_logo_url").value = "";
          // fetchCompanies();
        })
        .catch((error) => {
          console.error("Error:", error);
        });
    })
    .catch((error) => {
      console.error(error);
    });
});


const fetchCompanies = () => fetch("/companies").then((response)=>{
  return response.json();
}).then((companies) => {
const companyContainer = document.getElementById("companiesDisplay");
companyContainer.innerHTML = "";
const reversedCompanies = companies.reverse();
reversedCompanies.forEach((company) => {
  const companyCard = `
          <div class="card" style="border: 1px solid black; width: 500px; margin: 10px; padding: 10px;">
              <h2>${company.company_name}</h2>
              <img src="${company.company_logo_url}" alt="${company.company_name} logo" 
                   style="width: 100px; height: auto; margin-bottom: 10px;">
              <p><strong>Headquarter:</strong> ${company.company_headquarter}</p>
              <p><strong>Founded Year:</strong> ${company.company_founded_year}</p>
              <p><strong>Overall Rating:</strong> ${company.company_overall_rating} / 5</p>
              <p>${company.company_description}</p>
              <p><strong>Date Created:</strong> ${new Date(company.company_date_created).toLocaleDateString()}</p>
              <p><strong>Last Updated:</strong> ${new Date(company.company_date_updated).toLocaleDateString()}</p>
          </div>
        `;
        companyContainer.innerHTML += companyCard;
});

}).catch((error)=> {
console.log(error);
})

