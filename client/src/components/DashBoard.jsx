import React, { useEffect, useState } from "react";
const base = import.meta.env.VITE_BASE_URL || "/";

const Dashboard = ({ user }) => {
  const [statistics, setStatistics] = useState({
    total_books: 0,
    total_users: 0,
  });
  const [retards, setRetards] = useState(0);

  useEffect(() => {
    fetch(base + "api/statistics", {
      credentials: "include",
    })
      .then((response) =>
        response.status === 200
          ? response.json()
          : (function () {
              throw "error";
            })()
      )
      .then((data) => setStatistics(data))
      .catch((error) => console.error("Erreur:", error));
  }, []);

  useEffect(() => {
    if (!user) return;
    fetch(base + "api/emprunts/alertes/" + user.id, {
      credentials: "include",
    })
      .then((res) => res.json())
          .then(data => {
     if (data.hasAlert) {
       setRetards(data.message); 
     } else {
       setRetards("Aucun emprunt en retard");
     }
    })
      .catch((err) => console.error(err));
  }, [user]);

  return (
    <div className="container">
      <h1>Dashboard</h1>
      <div className="statistic">
        <h3>Total des Livres</h3>
        <p>{statistics.total_books}</p>
      </div>
      <div className="statistic">
        <h3>Utilisateurs Enregistrés</h3>
        <p>{statistics.total_users}</p>
      </div>
      {user && (
        <div className="statistic">
        <h3>Vos emprunts en retard</h3>
        <p>{retards}</p>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
