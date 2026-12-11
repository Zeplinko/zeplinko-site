#!/bin/sh

# Function to register git hooks
register_git_hooks() {
  echo "** Registering git hooks..."
  ./register-git-hooks.sh
}

# Function to check code format with prettier
check_code_format() {
  echo "** Running prettier check..."
  npx prettier . --check --ignore-unknown
}

# Function to validate the content data files
validate_content() {
  echo "** Validating content data..."
  node scripts/validate-content.js
}

# Function to generate routes.txt from base routes + content
build_routes() {
  echo "** Building routes.txt..."
  node scripts/build-routes.js
}

# Function to generate src/sitemap.xml from base sitemap + content
build_sitemap() {
  echo "** Building sitemap.xml..."
  node scripts/build-sitemap.js
}

# Function to build the node project
build_project() {
  echo "** Building project..."
  ng build
}

# Function to publish the prerendered /404 route as 404.html. Cloudflare Pages
# serves that file, with a 404 status, for any path that has no page. Also
# removes index.csr.html, Angular's unrendered client-side shell: every page is
# prerendered, and Cloudflare would otherwise serve the shell at /index.csr.
publish_404_page() {
  echo "** Publishing 404.html..."
  out=dist/zeplinko-site/browser
  mv "$out/404/index.html" "$out/404.html" && rmdir "$out/404" &&
    rm -f "$out/index.csr.html"
}

# Main function to orchestrate the steps
main() {
  if register_git_hooks && \
     check_code_format && \
     validate_content && \
     build_routes && \
     build_sitemap && \
     build_project && \
     publish_404_page; then
    echo "Build Succeeded"
    exit 0
  else
    echo "Build Failed"
    exit 255
  fi
}

# Execute the main function
main
