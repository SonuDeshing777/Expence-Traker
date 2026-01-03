import React, { createContext, useContext, useEffect, useReducer, useState } from "react";

// ---------------------------
// Expense Tracker (single-file)
// - React + Context API
// - Tailwind CSS for styling
// - react-chartjs-2 + chart.js for visualization
// - LocalStorage for persistence
// ---------------------------

// ---------------------------
// Helper: LocalStorage wrapper
// ---------------------------
const STORAGE_KEY = "expenses_v1";
const saveToStorage = (data) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error("Failed to save to localStorage", e);
  }
};
const loadFromStorage = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Failed to load from localStorage", e);
    return [];
  }
};

// ---------------------------
// Context + Reducer
// ---------------------------
const ExpenseContext = createContext();

const actions = {
  ADD: "ADD",
  DELETE: "DELETE",
  UPDATE: "UPDATE",
  SET: "SET",
  CLEAR: "CLEAR",
};

function expenseReducer(state, action) {
  switch (action.type) {
    case actions.SET:
      return action.payload;
    case actions.ADD:
      return [action.payload, ...state];
    case actions.DELETE:
      return state.filter((e) => e.id !== action.payload);
    case actions.UPDATE:
      return state.map((e) => (e.id === action.payload.id ? action.payload : e));
    case actions.CLEAR:
      return [];
    default:
      return state;
  }
}

export function ExpenseProvider({ children }) {
  const [state, dispatch] = useReducer(expenseReducer, [], loadFromStorage);

  useEffect(() => {
    saveToStorage(state);
  }, [state]);

  const addExpense = (expense) => dispatch({ type: actions.ADD, payload: expense });
  const deleteExpense = (id) => dispatch({ type: actions.DELETE, payload: id });
  const updateExpense = (expense) => dispatch({ type: actions.UPDATE, payload: expense });
  const setExpenses = (list) => dispatch({ type: actions.SET, payload: list });
  const clearExpenses = () => dispatch({ type: actions.CLEAR });

  return (
    <ExpenseContext.Provider value={{ expenses: state, addExpense, deleteExpense, updateExpense, setExpenses, clearExpenses }}>
      {children}
    </ExpenseContext.Provider>
  );
}

export const useExpenses = () => useContext(ExpenseContext);

// ---------------------------
// Components
// ---------------------------

// Utility: generate id
const uid = () => Math.random().toString(36).slice(2, 9);

function ExpenseForm({ editItem, onCancel }) {
  const { addExpense, updateExpense } = useExpenses();
  const [description, setDescription] = useState(editItem?.description || "");
  const [amount, setAmount] = useState(editItem?.amount ?? "");
  const [category, setCategory] = useState(editItem?.category || "Other");

  useEffect(() => {
    setDescription(editItem?.description || "");
    setAmount(editItem?.amount ?? "");
    setCategory(editItem?.category || "Other");
  }, [editItem]);

  const reset = () => {
    setDescription("");
    setAmount("");
    setCategory("Other");
  };

  const submit = (e) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!description || !amt || isNaN(amt)) return alert("Please provide a valid description and amount.");

    if (editItem) {
      updateExpense({ ...editItem, description, amount: amt, category });
      onCancel?.();
    } else {
      addExpense({ id: uid(), description, amount: amt, category, date: new Date().toISOString() });
      reset();
    }
  };

  return (
    <form onSubmit={submit} className="bg-white p-4 rounded-lg shadow">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <input className="p-2 border rounded" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
        <input className="p-2 border rounded" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} type="number" step="0.01" />
        <select className="p-2 border rounded" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option>Food</option>
          <option>Transport</option>
          <option>Shopping</option>
          <option>Bills</option>
          <option>Entertainment</option>
          <option>Other</option>
        </select>
      </div>

      <div className="flex gap-2 mt-3">
        <button className="px-4 py-2 bg-blue-600 text-white rounded" type="submit">
          {editItem ? "Update" : "Add"}
        </button>
        {editItem ? (
          <button type="button" onClick={onCancel} className="px-4 py-2 bg-gray-200 rounded">
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}

function ExpenseList() {
  const { expenses, deleteExpense } = useExpenses();
  const [editing, setEditing] = useState(null);

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-lg shadow">
        <h3 className="font-semibold mb-2">Add / Edit Expense</h3>
        <ExpenseForm editItem={editing} onCancel={() => setEditing(null)} />
      </div>

      <div className="bg-white p-4 rounded-lg shadow">
        <h3 className="font-semibold mb-2">Expenses</h3>
        {expenses.length === 0 ? (
          <p className="text-gray-500">No expenses yet — add one above.</p>
        ) : (
          <ul className="divide-y">
            {expenses.map((e) => (
              <li key={e.id} className="py-2 flex justify-between items-center">
                <div>
                  <div className="font-medium">{e.description}</div>
                  <div className="text-sm text-gray-500">{e.category} • {new Date(e.date).toLocaleString()}</div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="font-semibold">₹{Number(e.amount).toFixed(2)}</div>
                  <button onClick={() => setEditing(e)} className="px-3 py-1 border rounded">Edit</button>
                  <button onClick={() => { if (confirm('Delete this expense?')) deleteExpense(e.id); }} className="px-3 py-1 bg-red-500 text-white rounded">Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// Chart component using Chart.js (react-chartjs-2)
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Pie } from "react-chartjs-2";
ChartJS.register(ArcElement, Tooltip, Legend);

function ExpenseChart() {
  const { expenses } = useExpenses();

  // aggregate by category
  const byCategory = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + Number(e.amount);
    return acc;
  }, {});

  const labels = Object.keys(byCategory);
  const data = {
    labels,
    datasets: [
      {
        label: "Expenses",
        data: labels.map((l) => byCategory[l]),
      },
    ],
  };

  const total = expenses.reduce((s, e) => s + Number(e.amount), 0);

  return (
    <div className="bg-white p-4 rounded-lg shadow">
      <h3 className="font-semibold mb-2">Spending by Category</h3>
      {expenses.length === 0 ? (
        <p className="text-gray-500">No data to display.</p>
      ) : (
        <div className="flex flex-col md:flex-row items-center gap-4">
          <div style={{ width: 260 }}>
            <Pie data={data} />
          </div>
          <div>
            <div className="text-gray-600">Total</div>
            <div className="text-2xl font-bold">₹{total.toFixed(2)}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function Summary({ onClear }) {
  const { expenses } = useExpenses();
  const total = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const count = expenses.length;
  const latest = expenses[0];

  return (
    <div className="bg-white p-4 rounded-lg shadow space-y-2">
      <div className="flex justify-between items-center">
        <div>
          <div className="text-sm text-gray-500">Total expenses</div>
          <div className="text-xl font-bold">₹{total.toFixed(2)}</div>
        </div>
        <div>
          <div className="text-sm text-gray-500">Records</div>
          <div className="text-xl font-bold">{count}</div>
        </div>
      </div>

      {latest ? (
        <div className="text-sm text-gray-600">Latest: {latest.description} • ₹{Number(latest.amount).toFixed(2)}</div>
      ) : null}

      <div className="pt-2">
        <button onClick={onClear} className="px-3 py-2 bg-red-600 text-white rounded">Clear all</button>
      </div>
    </div>
  );
}

// ---------------------------
// Main App
// ---------------------------
export default function App() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <ExpenseProvider>
      <div className="min-h-screen bg-gray-100 p-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <ExpenseList />
            <ExpenseChart />
          </div>

          <div className="space-y-6">
            <Summary onClear={() => {
              if (confirm('Clear all expenses?')) {
                const ev = new Event('clearExpenses');
                window.dispatchEvent(ev);
                // fallback: directly access localStorage and reload
                localStorage.removeItem(STORAGE_KEY);
                location.reload();
              }
            }} />

            <div className="bg-white p-4 rounded-lg shadow">
              <h3 className="font-semibold mb-2">Tips</h3>
              <ul className="list-disc pl-5 text-sm text-gray-600">
                <li>Use categories to see where you spend the most.</li>
                <li>Data is stored locally in your browser (LocalStorage).</li>
                <li>Chart updates automatically when you add expenses.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </ExpenseProvider>
  );
}
