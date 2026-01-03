const incomeInput = document.getElementById("incomeInput");
const balance = document.getElementById("balance");
const totalIncome = document.getElementById("totalIncome");
const expenses = document.querySelectorAll(".expense");

function updateBalance() {
    let income = parseFloat(incomeInput.value) || 0;
    totalIncome.innerText = "₹" + income;

    let totalExpense = 0;
    expenses.forEach(exp => {
        totalExpense += parseFloat(exp.value) || 0;
    });

    balance.innerText = "₹" + (income - totalExpense);
}

incomeInput.addEventListener("input", updateBalance);
expenses.forEach(exp => {
    exp.addEventListener("input", updateBalance);
});
