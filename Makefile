css:
	npx tailwindcss -i ./input.css -o ./style.css --watch

build:
	npx tailwindcss -i ./input.css -o ./style.css --minify
