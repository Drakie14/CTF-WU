---
{
  title: SQLi Bypass WAF,
  date: 2026-12-17,
  ctf: WannaGame Freshman 2026,
  category: web,
  difficulty: Bronze 2,
  tags:
    [
      SQL Injection,
      WAF Bypass,
      UNION,
      Filter Bypass,
      Source Code Review,
      Python
    ]
}
---

# Đề bài 
Author: vivixect0r
File: [sqli_bypass_waf](https://github.com/Drakie14/Challenges/blob/main/WannaGame%20Freshman%202026/sqli_bypass_waf.zip)
# Solution 
## Attacker input
Đọc qua source code và dựa vào tên của bài thì ta biết được đây là một bài SQL Injection cần bypass WAF -> Trước tiên ta tìm xem input mà người dùng kiểm soát được. Thì thấy ở route `/search` ta truyền vào SQL database thông qua param "title", ta chỉ cần đơn giản là nhập vào ô tìm kiếm
![image.png](./image.png)
```python
@app.route("/search")
def search():
    q = request.args.get("title", "")
    return run_search(q)
```
## Cách lấy flag
![4-image.png](./4-image.png)
-> Để lấy flag thì cần SQL Injection SELECT bảng users
## WAF bypass
Đọc ngược hàm `run_search`
```python
def run_search(q):
    if waf_block(q):
        return ..., 403

    sql = "SELECT id, title, genre, synopsis FROM anime WHERE title LIKE '%{}%'".format(q)
  ...
  try:
        cur.execute(sql)
        ...
```
Vậy `q` chính là biến mà ta truyền vào, được kiểm tra bằng hàm `waf_block` trước khi nhét thẳng vào sql để execute . Tiếp đến kiểm tra bộ lọc bằng cách truy ngược hàm trên 
```python
BLOCKED_WS = [" ", "\n", "\r", "\f", "\v"]


def waf_block(q: str) -> bool:
    return any(ch in q for ch in BLOCKED_WS)
```
-> Filter lọc dấu space và các dấu xuống dòng (các dấu này đều có mục đích phân tách ra thành câu lệnh SQL)
Vậy ta chỉ cần đơn giản truyền vào 1 câu lệnh SQL mà không cần các dấu trên. 
![2-image.png](./2-image.png)
Đọc trên [Quora](https://www.quora.com/Is-it-possible-to-make-a-SQL-query-with-no-spaces) thì nhận thấy có thể sử dụng các ký tự phân tách token (token separators) để thay cho dấu cách 
Ở đây tôi chọn cách dùng dấu comment để làm kí tự phân cách: 
"SQL supports `/*...*/` and `--` comments. A comment between tokens counts as separation though it contains non-space characters"
mà `--` biến tất cả những dòng sau nó thành comment, còn `/*...*/` biến phần nằm giữa `/*` và `*/` thành comment
-> Ta có thể dùng `\**\` thay cho literal space
## Cách để SELECT 2 bảng cùng lúc
Sử dụng lệnh `UNION` cơ bản để SELECT 2 bảng trên cùng 1 dòng lệnh, tham khảo thêm trên GeeksforGeeks. 
-> Payload: 
```
drakie14'UNION/**/SELECT/**/id,flag,flag,flag/**/FROM/**/users--`
```
![5-image.png](./5-image.png)
-> Flag: `W1{i_miss_kaori}`
