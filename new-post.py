# makes the page for a new post, what's in the post goes in js/posts.js
# usage: python3 new-post.py lisbon "Lisbon in August"
import pathlib
import sys

slug, title = sys.argv[1:]
tapas = pathlib.Path(__file__).resolve().parent / "tapas"

# every post page is the same apart from these two
page = (tapas / "paris/index.html").read_text()
page = page.replace("paris", slug).replace("Paris", title)

(tapas / slug).mkdir()
(tapas / slug / "index.html").write_text(page)
print(f"made tapas/{slug}/, now add it to js/posts.js")
