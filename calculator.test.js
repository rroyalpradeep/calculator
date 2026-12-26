const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const source = fs.readFileSync(process.env.CALCULATOR_SOURCE || path.join(__dirname, 'calculator.js'), 'utf8');
const KEYS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '.', '+', '-', '*', '/', '%', 'AC', 'DEL', '='];

function calculator() {
    const input = { value: '' };
    const buttons = KEYS.map(key => ({
        innerHTML: key,
        textContent: key,
        addEventListener(type, listener) {
            assert.equal(type, 'click');
            this.click = () => listener({ target: this });
        }
    }));
    vm.runInNewContext(source, {
        document: {
            getElementById: id => {
                assert.equal(id, 'inputBox');
                return input;
            },
            querySelectorAll: selector => {
                assert.equal(selector, 'button');
                return buttons;
            }
        }
    });
    return (...keys) => {
        for (const key of keys) buttons.find(button => button.textContent === key).click();
        return String(input.value);
    };
}

test('arithmetic precedence, division and subtraction', () => {
    const press = calculator();
    assert.equal(press('2', '+', '3', '*', '4', '=', '/', '2', '-', '1', '='), '6');
});
test('decimal and signed values', () => {
    assert.equal(calculator()('-', '.', '5', '*', '4', '='), '-2');
});
test('delete after equals', () => {
    assert.equal(calculator()('1', '2', '+', '3', '=', 'DEL'), '1');
});
test('delete after percent', () => {
    assert.equal(calculator()('5', '0', '%', 'DEL'), '0.');
});
test('percent preserves the existing divide-by-100 behavior', () => {
    assert.equal(calculator()('2', '5', '%'), '0.25');
});
test('malformed arithmetic reports an error; delete can repair it', () => {
    const press = calculator();
    assert.equal(press('1', '+', '='), 'Error');
    assert.equal(press('DEL', '='), '1');
});
test('invalid result recovers on next digit or clear', () => {
    const press = calculator();
    assert.equal(press('1', '/', '0', '='), 'Error');
    assert.equal(press('4', '+', '2', '='), '6');
    assert.equal(press('AC'), '');
});
test('empty expression does not throw', () => {
    assert.equal(calculator()('='), 'Error');
});
test('large results can be reused in scientific notation', () => {
    const press = calculator();
    assert.equal(press('1', ...Array(11).fill('00'), '=', '/', '1', '0', '='), '1e+21');
});
test('input is bounded and unsupported syntax fails safely', () => {
    const press = calculator();
    assert.equal(press(...Array(300).fill('9')).length, 256);
    assert.equal(press('AC', '2', '*', '*', '3', '='), 'Error');
});
