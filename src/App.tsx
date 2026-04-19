import { useEffect, useState } from "react";
import "./App.css";
import { supabase } from "./supabaseClient";
import { Pie, Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js";

// Register Chart.js components
ChartJS.register(
  ArcElement,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
);

type Expense = {
  id: number;
  title: string;
  amount: number;
  category: string;
  created_at?: string; 
};

function App() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [searchTerm, setSearchTerm] = useState(""); // New state for search

  // Fetch expenses from Supabase
  const fetchExpenses = async () => {
    const { data, error } = await supabase.from("expenses").select("*");
    if (error) {
      console.error("Error fetching data:", error);
      return;
    }
    
    if (data) {
      const processedData = data.map((exp) => ({
        ...exp,
        date: exp.created_at ? new Date(exp.created_at) : new Date(),
      }));
      setExpenses(processedData);
    } else {
      setExpenses([]);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  // Add Expense
  const addExpense = async () => {
    if (!title || !amount) return;
    
    const { error } = await supabase.from("expenses").insert([
      {
        title,
        amount: Number(amount),
        category,
      },
    ]);

    if (error) {
      console.error("Error adding expense:", error);
    } else {
      setTitle("");
      setAmount("");
      setCategory("Food");
      fetchExpenses();
    }
  };

  // Delete Expense
  const deleteExpense = async (id: number) => {
    const { error } = await supabase
      .from("expenses")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Error deleting expense:", error);
    } else {
      fetchExpenses();
    }
  };

  // Calculate Total Expenses (from ALL expenses, not filtered)
  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);

  // Filter expenses based on search term (case-insensitive)
  const filteredExpenses = expenses.filter((exp) =>
    exp.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Pie Chart Data (Category)
  // Note: Charts show ALL expenses, not filtered ones
  const categoryData = expenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
    return acc;
  }, {} as Record<string, number>);

  const pieChartData = {
    labels: Object.keys(categoryData),
    datasets: [
      {
        label: "Spending by Category",
        data: Object.values(categoryData),
        backgroundColor: [
          "rgba(255, 99, 132, 0.6)",
          "rgba(54, 162, 235, 0.6)",
          "rgba(255, 206, 86, 0.6)",
          "rgba(75, 192, 192, 0.6)",
          "rgba(153, 102, 255, 0.6)",
        ],
        borderColor: [
          "rgba(255, 99, 132, 1)",
          "rgba(54, 162, 235, 1)",
          "rgba(255, 206, 86, 1)",
          "rgba(75, 192, 192, 1)",
          "rgba(153, 102, 255, 1)",
        ],
        borderWidth: 1,
      },
    ],
  };

  const pieChartOptions = {
    responsive: true,
    plugins: {
      legend: { position: "top" as const },
      tooltip: {
        callbacks: {
          label: (context: any) => {
            const label = context.label || "";
            const value = context.parsed || 0;
            const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
            const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
            return `${label}: $${value} (${percentage}%)`;
          },
        },
      },
    },
  };

  // Line Chart Data (Monthly Trends)
  const monthlyMap = expenses.reduce((acc, exp) => {
    const date = exp.date;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    
    if (!acc[key]) {
      acc[key] = {
        label: date.toLocaleString("default", { month: "short", year: "numeric" }),
        value: 0,
        sortKey: date.getTime()
      };
    }
    acc[key].value += exp.amount;
    return acc;
  }, {} as Record<string, { label: string, value: number, sortKey: number }>);

  const sortedMonthlyData = Object.values(monthlyMap).sort((a, b) => a.sortKey - b.sortKey);

  const lineChartData = {
    labels: sortedMonthlyData.map(item => item.label),
    datasets: [
      {
        label: "Monthly Spending",
        data: sortedMonthlyData.map(item => item.value),
        fill: true,
        backgroundColor: "rgba(54, 162, 235, 0.2)",
        borderColor: "rgba(54, 162, 235, 1)",
        tension: 0.3,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  const lineChartOptions = {
    responsive: true,
    plugins: {
      legend: { position: "top" as const },
      tooltip: {
        mode: "index" as const,
        intersect: false,
      },
    },
    scales: {
      x: {
        title: { display: true, text: "Month" },
      },
      y: {
        title: { display: true, text: "Amount ($)" },
        beginAtZero: true,
      },
    },
  };

  return (
    <div className="container">
      <h2>Expense Tracker</h2>
      <div className="formRow">
        <input
          type="text"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input
          type="number"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="Food">Food</option>
          <option value="Transport">Transport</option>
          <option value="Shopping">Shopping</option>
          <option value="Bills">Bills</option>
          <option value="Other">Other</option>
        </select>
        <button onClick={addExpense}>Add Expense</button>
      </div>
      
      {/* Search Input */}
      <div className="formRow">
        <input
          type="text"
          placeholder="Search by title..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="searchInput"
        />
      </div>
      
      {/* Total Expenses Display */}
      <div className="totalExpenses">
        <strong>Total Expenses: ${totalExpenses.toFixed(2)}</strong>
      </div>

      {/* Pie Chart Section */}
      <div className="chartContainer">
        <h3>Spending by Category</h3>
        {expenses.length > 0 ? (
          <Pie data={pieChartData} options={pieChartOptions} />
        ) : (
          <p>No expenses to display.</p>
        )}
      </div>

      {/* Line Chart Section */}
      <div className="chartContainer">
        <h3>Monthly Spending Trends</h3>
        {expenses.length > 0 ? (
          <Line data={lineChartData} options={lineChartOptions} />
        ) : (
          <p>Add expenses over time to see trends.</p>
        )}
      </div>

      {/* Expense List (Filtered) */}
      <ul>
        {filteredExpenses.length > 0 ? (
          filteredExpenses.map((exp) => (
            <li key={exp.id}>
              {exp.title} - ${exp.amount} ({exp.category})
              <button 
                className="deleteBtn" 
                onClick={() => deleteExpense(exp.id)}
              >
                Delete
              </button>
            </li>
          ))
        ) : (
          <p>No expenses found matching "{searchTerm}"</p>
        )}
      </ul>
    </div>
  );
}

export default App;