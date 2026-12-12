"""Create tables and load sample problems.

Run:  python seed.py          (adds problems that don't exist yet)
      python seed.py --reset  (drops ALL tables first, including users)

Expected outputs are computed from the reference solutions below, so test cases are always correct.
"""

import random
import sys

from app import app
from models import Problem, TestCase, db

rng = random.Random(42)


# ------------------------------------------------------------ reference solutions
def sol_sum(inp):
    a, b = map(int, inp.split())
    return str(a + b)


def sol_reverse(inp):
    return inp.rstrip("\n")[::-1]


def sol_fizzbuzz(inp):
    n = int(inp)
    out = []
    for i in range(1, n + 1):
        out.append("FizzBuzz" if i % 15 == 0 else "Fizz" if i % 3 == 0 else "Buzz" if i % 5 == 0 else str(i))
    return "\n".join(out)


def sol_max(inp):
    t = inp.split()
    n = int(t[0])
    return str(max(map(int, t[1 : n + 1])))


def sol_palindrome(inp):
    s = "".join(c.lower() for c in inp if c.isalnum())
    return "true" if s == s[::-1] else "false"


def sol_two_sum(inp):
    t = list(map(int, inp.split()))
    n, arr, target = t[0], t[1 : t[0] + 1], t[t[0] + 1]
    seen = {}
    for i, x in enumerate(arr):
        if target - x in seen:
            return f"{seen[target - x]} {i}"
        seen[x] = i
    raise ValueError("no answer")


def sol_parens(inp):
    s = inp.strip()
    pairs = {")": "(", "]": "[", "}": "{"}
    st = []
    for c in s:
        if c in "([{":
            st.append(c)
        elif not st or st.pop() != pairs[c]:
            return "false"
    return "true" if not st else "false"


def sol_longest_sub(inp):
    s = inp.rstrip("\n")
    last, best, start = {}, 0, 0
    for i, c in enumerate(s):
        if c in last and last[c] >= start:
            start = last[c] + 1
        last[c] = i
        best = max(best, i - start + 1)
    return str(best)


def sol_islands(inp):
    lines = inp.split("\n")
    r, c = map(int, lines[0].split())
    g = [list(lines[1 + i].strip()) for i in range(r)]
    cnt = 0
    for i in range(r):
        for j in range(c):
            if g[i][j] == "1":
                cnt += 1
                stack = [(i, j)]
                g[i][j] = "0"
                while stack:
                    x, y = stack.pop()
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < r and 0 <= ny < c and g[nx][ny] == "1":
                            g[nx][ny] = "0"
                            stack.append((nx, ny))
    return str(cnt)


def sol_rain(inp):
    t = list(map(int, inp.split()))
    h = t[1 : t[0] + 1]
    l, r, lm, rm, water = 0, len(h) - 1, 0, 0, 0
    while l < r:
        if h[l] < h[r]:
            lm = max(lm, h[l])
            water += lm - h[l]
            l += 1
        else:
            rm = max(rm, h[r])
            water += rm - h[r]
            r -= 1
    return str(water)


def sol_edit(inp):
    a, b = (inp.split("\n") + ["", ""])[:2]
    a, b = a.strip(), b.strip()
    prev = list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        cur = [i] + [0] * len(b)
        for j in range(1, len(b) + 1):
            cur[j] = prev[j - 1] if a[i - 1] == b[j - 1] else 1 + min(prev[j - 1], prev[j], cur[j - 1])
        prev = cur
    return str(prev[-1])


def sol_lis(inp):
    import bisect

    t = list(map(int, inp.split()))
    tails = []
    for x in t[1 : t[0] + 1]:
        k = bisect.bisect_left(tails, x)
        if k == len(tails):
            tails.append(x)
        else:
            tails[k] = x
    return str(len(tails))


# ------------------------------------------------------------ input generators
def arr_input(arr, extra=None):
    s = f"{len(arr)}\n{' '.join(map(str, arr))}"
    return s + (f"\n{extra}" if extra is not None else "")


def rand_word(n, alphabet="abcdefghijklmnopqrstuvwxyz"):
    return "".join(rng.choice(alphabet) for _ in range(n))


def two_sum_case(n):
    # Every value is a multiple of 3 except two values that are ≡ 1 (mod 3).
    # target ≡ 2 (mod 3), so only those two can sum to it -> the answer is unique.
    arr = [3 * v for v in rng.sample(range(-3 * 10**8, 3 * 10**8), n)]
    i, j = sorted(rng.sample(range(n), 2))
    arr[i] = 3 * rng.randint(-10**8, 10**8) + 1
    arr[j] = 3 * rng.randint(-10**8, 10**8) + 1
    return arr_input(arr, arr[i] + arr[j])


def grid_case(r, c, p):
    rows = ["".join("1" if rng.random() < p else "0" for _ in range(c)) for _ in range(r)]
    return f"{r} {c}\n" + "\n".join(rows)


def balanced(n):
    out, st = [], []
    for _ in range(n):
        if st and rng.random() < 0.5:
            out.append({"(": ")", "[": "]", "{": "}"}[st.pop()])
        else:
            c = rng.choice("([{")
            st.append(c)
            out.append(c)
    while st:
        out.append({"(": ")", "[": "]", "{": "}"}[st.pop()])
    return "".join(out)


# ------------------------------------------------------------ problems
PROBLEMS = [
    {
        "title": "Sum of Two Numbers",
        "slug": "sum-of-two-numbers",
        "difficulty": "Easy",
        "tags": "math,basics",
        "description": "Given two integers a and b, print their sum.\n\nThis is the classic warm-up problem — make sure you read input from standard input and print the answer to standard output.",
        "input_format": "A single line containing two integers a and b separated by a space.",
        "output_format": "Print a single integer: a + b.",
        "constraints": "-10^9 ≤ a, b ≤ 10^9",
        "solve": sol_sum,
        "samples": ["3 5", "-4 10"],
        "hidden": ["0 0", "1000000000 1000000000", "-1000000000 -1000000000", "123456789 -987654321"],
    },
    {
        "title": "Reverse a String",
        "slug": "reverse-a-string",
        "difficulty": "Easy",
        "tags": "strings",
        "description": "Given a string s, print it in reverse order.",
        "input_format": "A single line containing the string s (no spaces).",
        "output_format": "Print the reversed string.",
        "constraints": "1 ≤ |s| ≤ 10^5\ns contains only lowercase/uppercase English letters and digits.",
        "solve": sol_reverse,
        "samples": ["hello", "CodeArena"],
        "hidden": ["a", "racecar", "abc123XYZ", rand_word(100000)],
    },
    {
        "title": "FizzBuzz",
        "slug": "fizzbuzz",
        "difficulty": "Easy",
        "tags": "math,loops",
        "description": "For every number i from 1 to n, print on its own line:\n• \"FizzBuzz\" if i is divisible by both 3 and 5\n• \"Fizz\" if i is divisible by 3\n• \"Buzz\" if i is divisible by 5\n• otherwise the number i itself",
        "input_format": "A single integer n.",
        "output_format": "n lines as described above.",
        "constraints": "1 ≤ n ≤ 10^4",
        "solve": sol_fizzbuzz,
        "samples": ["5", "15"],
        "hidden": ["1", "3", "100", "10000"],
    },
    {
        "title": "Find the Maximum",
        "slug": "find-the-maximum",
        "difficulty": "Easy",
        "tags": "arrays",
        "description": "Given an array of n integers, print the largest element.",
        "input_format": "The first line contains n.\nThe second line contains n space-separated integers.",
        "output_format": "Print the maximum element.",
        "constraints": "1 ≤ n ≤ 10^5\n-10^9 ≤ a[i] ≤ 10^9",
        "solve": sol_max,
        "samples": [arr_input([3, 9, 2, 7]), arr_input([-5, -1, -8])],
        "hidden": [arr_input([42]), arr_input([rng.randint(-10**9, 10**9) for _ in range(100000)]), arr_input([-10**9] * 5)],
    },
    {
        "title": "Valid Palindrome",
        "slug": "valid-palindrome",
        "difficulty": "Easy",
        "tags": "strings,two-pointers",
        "description": "A phrase is a palindrome if, after converting all uppercase letters to lowercase and removing all non-alphanumeric characters, it reads the same forward and backward.\n\nGiven a string s, print \"true\" if it is a palindrome, otherwise print \"false\".",
        "input_format": "A single line containing the string s (may contain spaces and punctuation).",
        "output_format": "Print true or false.",
        "constraints": "1 ≤ |s| ≤ 2·10^5",
        "solve": sol_palindrome,
        "samples": ["A man, a plan, a canal: Panama", "race a car"],
        "hidden": [" ", "ab_a", "0P", "Was it a car or a cat I saw?", "No lemon, no melon"],
    },
    {
        "title": "Two Sum",
        "slug": "two-sum",
        "difficulty": "Medium",
        "tags": "arrays,hashing",
        "description": "Given an array of n integers and an integer target, find the two indices i and j (i < j, 0-based) such that a[i] + a[j] = target.\n\nIt is guaranteed that exactly one such pair exists.",
        "input_format": "The first line contains n.\nThe second line contains n space-separated integers.\nThe third line contains target.",
        "output_format": "Print the two indices i and j separated by a space, with i < j.",
        "constraints": "2 ≤ n ≤ 10^5\n-10^9 ≤ a[i], target ≤ 10^9\nAn O(n²) solution will time out on the largest tests.",
        "solve": sol_two_sum,
        "samples": [arr_input([2, 7, 11, 15], 9), arr_input([3, 2, 4], 6)],
        "hidden": [arr_input([3, 3], 6), two_sum_case(10), two_sum_case(1000), two_sum_case(100000)],
    },
    {
        "title": "Valid Parentheses",
        "slug": "valid-parentheses",
        "difficulty": "Medium",
        "tags": "stack,strings",
        "description": "Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.\n\nA string is valid if:\n1. Open brackets are closed by the same type of brackets.\n2. Open brackets are closed in the correct order.\n3. Every close bracket has a corresponding open bracket.",
        "input_format": "A single line containing the string s.",
        "output_format": "Print true if the string is valid, otherwise false.",
        "constraints": "1 ≤ |s| ≤ 10^5",
        "solve": sol_parens,
        "samples": ["()[]{}", "(]"],
        "hidden": ["([)]", "{[]}", "(", "]", balanced(50000), balanced(50000) + ")", "(" * 50000 + ")" * 49999],
    },
    {
        "title": "Longest Substring Without Repeating Characters",
        "slug": "longest-substring-without-repeating",
        "difficulty": "Medium",
        "tags": "strings,sliding-window",
        "description": "Given a string s, find the length of the longest substring that contains no repeating characters.",
        "input_format": "A single line containing the string s (no spaces).",
        "output_format": "Print a single integer — the length of the longest such substring.",
        "constraints": "1 ≤ |s| ≤ 10^5\ns consists of English letters and digits.",
        "solve": sol_longest_sub,
        "samples": ["abcabcbb", "bbbbb"],
        "hidden": ["pwwkew", "a", "dvdf", "abcdefghijklmnopqrstuvwxyz", rand_word(100000), rand_word(100000, "abc")],
    },
    {
        "title": "Number of Islands",
        "slug": "number-of-islands",
        "difficulty": "Medium",
        "tags": "graphs,dfs,bfs",
        "description": "You are given an r × c grid of '1's (land) and '0's (water). An island is a group of land cells connected horizontally or vertically. Count the number of islands.",
        "input_format": "The first line contains r and c.\nThe next r lines each contain a string of c characters ('0' or '1').",
        "output_format": "Print the number of islands.",
        "constraints": "1 ≤ r, c ≤ 300",
        "solve": sol_islands,
        "samples": ["4 5\n11110\n11010\n11000\n00000", "4 5\n11000\n11000\n00100\n00011"],
        "hidden": ["1 1\n0", "1 1\n1", grid_case(20, 30, 0.4), grid_case(300, 300, 0.45), grid_case(300, 300, 0.9)],
    },
    {
        "title": "Trapping Rain Water",
        "slug": "trapping-rain-water",
        "difficulty": "Hard",
        "tags": "arrays,two-pointers",
        "description": "Given n non-negative integers representing an elevation map where the width of each bar is 1, compute how much water it can trap after raining.",
        "input_format": "The first line contains n.\nThe second line contains n space-separated non-negative integers (the heights).",
        "output_format": "Print the total units of trapped water.",
        "constraints": "1 ≤ n ≤ 2·10^5\n0 ≤ height[i] ≤ 10^5\nThe answer fits in a 64-bit integer.",
        "solve": sol_rain,
        "samples": [arr_input([0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]), arr_input([4, 2, 0, 3, 2, 5])],
        "hidden": [
            arr_input([5]),
            arr_input([1, 2, 3, 4, 5]),
            arr_input([5, 0, 5]),
            arr_input([rng.randint(0, 100000) for _ in range(200000)]),
            arr_input([100000] + [0] * 199998 + [100000]),
        ],
    },
    {
        "title": "Edit Distance",
        "slug": "edit-distance",
        "difficulty": "Hard",
        "tags": "dynamic-programming,strings",
        "description": "Given two strings a and b, return the minimum number of operations required to convert a into b.\n\nYou may perform these operations on a:\n• Insert a character\n• Delete a character\n• Replace a character",
        "input_format": "The first line contains string a.\nThe second line contains string b.",
        "output_format": "Print the minimum number of operations.",
        "constraints": "1 ≤ |a|, |b| ≤ 2000\nBoth strings contain only lowercase English letters.",
        "solve": sol_edit,
        "samples": ["horse\nros", "intention\nexecution"],
        "hidden": ["a\na", "abc\nxyz", "kitten\nsitting", rand_word(500) + "\n" + rand_word(500), rand_word(2000, "ab") + "\n" + rand_word(2000, "ab")],
    },
    {
        "title": "Longest Increasing Subsequence",
        "slug": "longest-increasing-subsequence",
        "difficulty": "Hard",
        "tags": "dynamic-programming,binary-search",
        "description": "Given an array of n integers, find the length of the longest strictly increasing subsequence.\n\nA subsequence is obtained by deleting some (possibly zero) elements without changing the order of the rest.",
        "input_format": "The first line contains n.\nThe second line contains n space-separated integers.",
        "output_format": "Print the length of the longest strictly increasing subsequence.",
        "constraints": "1 ≤ n ≤ 10^5\n-10^9 ≤ a[i] ≤ 10^9\nAn O(n²) solution will time out — think O(n log n).",
        "solve": sol_lis,
        "samples": [arr_input([10, 9, 2, 5, 3, 7, 101, 18]), arr_input([0, 1, 0, 3, 2, 3])],
        "hidden": [
            arr_input([7, 7, 7, 7]),
            arr_input([1]),
            arr_input(list(range(100000, 0, -1))),
            arr_input([rng.randint(-10**9, 10**9) for _ in range(100000)]),
            arr_input(list(range(100000))),
        ],
    },
]


def seed(reset=False):
    with app.app_context():
        if reset:
            db.drop_all()
        db.create_all()
        added = 0
        for spec in PROBLEMS:
            if Problem.query.filter_by(slug=spec["slug"]).first():
                continue
            p = Problem(
                title=spec["title"],
                slug=spec["slug"],
                difficulty=spec["difficulty"],
                description=spec["description"],
                input_format=spec["input_format"],
                output_format=spec["output_format"],
                constraints=spec["constraints"],
                tags=spec["tags"],
            )
            for inp in spec["samples"]:
                p.test_cases.append(TestCase(input=inp, expected_output=spec["solve"](inp), is_sample=True))
            for inp in spec["hidden"]:
                p.test_cases.append(TestCase(input=inp, expected_output=spec["solve"](inp), is_sample=False))
            db.session.add(p)
            added += 1
        db.session.commit()
        print(f"Seeded {added} new problem(s). Total problems: {Problem.query.count()}")


if __name__ == "__main__":
    seed(reset="--reset" in sys.argv)
