---
{
  title: TIU,
  date: 2026-12-14,
  ctf: WannaGame Freshman 2026,
  category: web,
  difficulty: Silver 4,
  tags: [ SSRF, Filter Bypass, Gopher, Redis, curl, URL Encoding ]
}
---

# Đề bài 
I just built a website for my school. Can you check it?

Author: winky
File: [TIU.zip](https://github.com/Drakie14/Challenges/blob/main/WannaGame%20Freshman%202026/tiu.zip)

HINT: 
![image.png](./image.png)
# Solution 
## Recon
Đầu tiên ta review source code trước. Ở `app.py`, nhận thấy tại route `/image`, ta có thể kiểm soát được params `url` và nó được chèn thẳng vào lệnh 
```
@app.get("/image")
def image():
    url = request.args.get("url")
    ...
    p = subprocess.run(["curl", "-s", "--max-time", "5", "-w", "%{stderr}%{http_code}|%{content_type}", "--", url], capture_output=True)
    ...
```
Từ hint biết được rằng đây là một bài [SSRF](https://portswigger.net/web-security/ssrf) -> Ta cần gọi được sever nội bộ `redis://127.0.0.1:6379` qua param `url` để trả dữ liệu về 
```python
REDIS_URL = os.environ.get("REDIS_URL", "redis://127.0.0.1:6379")
```
Tại `init.py`, FLAG được lấy từ sever [Redis](https://viblo.asia/p/tim-hieu-ve-redis-LzD5dXEW5jY) ở url `redis://127.0.0.1:6379`. Thấy có hàm [hset](https://redis.io/docs/latest/commands/hset/) để lấy key là string `"flags"`, field là chuỗi text 8 byte chuyển thành 16 kí tự hex để lưu giá trị của field là flag
![2-image.png](./2-image.png)
## Filter bypass
Ta sẽ dùng payload từ [PayloadsAllTheThings](https://github.com/swisskyrepo/PayloadsAllTheThings/tree/master/Server%20Side%20Request%20Forgery) để bypass filter của challenge
```python
BLOCKED = ("localhost", "0.0.0.0", "::1", "127.", "0177.", "0x7f", "::ffff:", "0:0:0:0:0:0:0:1", "2130706433", "017700000001")
```
Nhận thấy filter vẫn chưa block các domain này, ta dùng các domain này để redirect về host 127.0.0.1
![5-image.png](./5-image.png) 
## Gửi lệnh đến server redis bằng URL
Thông thường, ta sẽ cần [HGET](https://redis.io/docs/latest/commands/hget/) key và field để lấy được value, thế nhưng ở đây ta không biết được giá trị của field. Thế nhưng lại có lệnh [HGETALL](https://redis.io/docs/latest/commands/hgetall/), thậm chí còn lấy được cả value thay vì field chỉ với key

Vậy ta cần SSRF bypass filter đến `redis://127.0.0.1:6379` rồi gọi lệnh `HGETALL flags` để lấy được flag. Ta search cách để gửi lệnh đến server redis bằng URL thì nhận thấy ta có thể sử dụng `gopher`
![4-image.png](./4-image.png)
![3-image.png](./3-image.png)
## Exploit
Ta gửi request `GET /image?url=gopher://localh.st:6379/_INFO` thì trả về respone 200
![6-image.png](./6-image.png)
-> SSRF bypass filter và gửi lệnh redis thành công

Tiếp đến là chỉ cần GET `/image?url=gopher://localh.st:6379/_HGETALL flags`
Vấn đề ở đây là dấu space nằm giữa `HGETALL` và `flags`, ta cần phải encode nó. Đọc lại source thì thấy có hai tầng decode URL, vậy ta cần phải encode nó 2 lần thành `%2520`
1. Flask giải mã query param một lần: `request.args.get("url")`
→ `%2520` thành `%20`.
3. `curl` giải mã URL gopher lần nữa thành dấu space thật

-> Payload: 
`/image?url=gopher://localh.st:6379/_HGETALL%2520flags`
![7-image.png](./7-image.png)
-> Flag:
`W1{n1c3_7rY_d1ddy}`
