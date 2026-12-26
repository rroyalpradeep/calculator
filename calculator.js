const input = document.getElementById('inputBox');
const buttons = document.querySelectorAll('button');

let expression = '';
let hasError = false;
const MAX_EXPRESSION_LENGTH = 256;

// Only parse the arithmetic available on the calculator's keypad.
function calculate(text) {
    if (!text || text.length > MAX_EXPRESSION_LENGTH) {
        throw new Error('Invalid expression');
    }
    let position = 0;

    function number() {
        let sign = 1;
        if (text[position] === '+' || text[position] === '-') {
            if (text[position] === '-') sign = -1;
            position++;
        }
        // Scientific notation can appear in a previous calculation's result.
        const match = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(text.slice(position));
        if (!match) throw new Error('Expected a number');
        position += match[0].length;
        return sign * Number(match[0]);
    }

    function term() {
        let value = number();
        while (text[position] === '*' || text[position] === '/') {
            const operator = text[position++];
            const right = number();
            value = operator === '*' ? value * right : value / right;
        }
        return value;
    }

    let result = term();
    while (text[position] === '+' || text[position] === '-') {
        const operator = text[position++];
        const right = term();
        result = operator === '+' ? result + right : result - right;
    }
    if (position !== text.length || !Number.isFinite(result)) {
        throw new Error('Invalid result');
    }
    return result;
}

function updateDisplay() {
    input.value = hasError ? 'Error' : expression;
}

buttons.forEach(button => {
    button.addEventListener('click', event => {
        const key = event.target.textContent.trim();
        if (key === 'AC') {
            expression = '';
            hasError = false;
        } else if (key === 'DEL') {
            expression = expression.slice(0, -1);
            hasError = false;
        } else if (key === '=' || key === '%') {
            try {
                const result = calculate(expression);
                expression = String(key === '%' ? result / 100 : result);
                hasError = false;
            } catch {
                hasError = true;
            }
        } else if (/^(?:[0-9]|00|[.+*/-])$/.test(key)) {
            if (hasError) {
                expression = '';
                hasError = false;
            }
            if (expression.length + key.length <= MAX_EXPRESSION_LENGTH) {
                expression += key;
            }
        }
        updateDisplay();
    });
});
