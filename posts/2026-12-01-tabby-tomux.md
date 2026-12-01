---
title: Tabby tomux - Persistent SSH tabs in Tabby with tomux and tmux
date: 2026-12-01
description: How I use tomux to make remote tmux windows behave like local Tabby tabs, reconnect after closing Tabby, and organize work by project.
tags: [Tabby, SSH, tmux, persistence]
draft: false
---

[tomux](https://tabby-tomux.dariomarcelino.com) is a Tabby plugin that maps tabs to remote tmux windows, lets sessions survive closing the terminal, and restores them on reconnect.

I've been using **Windows Terminal** with WSL2 on a daily basis since 2019, and I've become a fan of it. While I prefer a Linux terminal such as GNOME's, on a Windows machine Windows Terminal + WSL does a very competent job.

However, in my current setup I'm doing less and less development work on my local machine and more on a **dev server** which I connect to via SSH. When I needed a single tab or perhaps two, that worked fine, but as I started adding more tabs, Claude Code sessions, I've started hitting the limit of that. SSH tabs are hard to restore and keep organized once you had several concurrent remote sessions.

The first solution I've tried was using **tmux**. I had used it in the past for running persistent tasks. However I couldn't, and I still can't, find tmux's shortcuts intuitive or practical. I got tired of pressing `Ctrl+b`  quickly.

The second solution was **WezTerm** - Wez's Terminal Emulator. WezTerm is pretty good and I liked it. Visually it's not as good as Windows Terminal and even after I spent some time playing with the styles I still wasn't happy. One thing that felt disruptive was being prompted every time I closed a tab, asking me if I wanted to continue.

Then I tried **Tabby** with the tmux plugin. Immediately I liked Tabby, I felt at home, perhaps because it's not too different from Windows Terminal. **Tabby-tmux** is a good plugin and it even supports tmux panes! The tmux plugin put its windows in a second tab bar, at the bottom. Ctrl+Tab switched the top-level Tabby tabs, leaving me with two different ways to navigate. I used Tabby + Tmux for a while but it wasn't quite the local terminal feeling I was hoping for.

Then I started considering more fringe avenues such as using **VS Code** for my terminal needs. On this path I discovered Code's **tmux-integrated** extension but VS Code felt excessive to be used only as a terminal.

I concluded two things: none of the existing solutions satisfied me and I needed something better suited to my needs to work daily on a remote dev machine. Hence **tomux** was born, a Tabby plugin to work on a remote machine but with a local terminal feeling. Pressing the '+' button opens a tmux window on the remote server. Closing Tabby leaves the remote tmux sessions running, so it's easy to reconnect and resume work. Nothing gets interrupted and it's easy to resume work. It's also possible to create different sessions, for example, for different projects or contexts. Claude Code support is also good. From the early prototype of tomux I knew I was on the right track.

But it wasn't quite there, one notable omission was the tab bell. Picture this, Claude code rings the terminal bell, you open the window and see 5 Claude Code tabs. Which one rang? Windows Terminal solves this by printing a bell emoji on the left of the tab title and so does [bell-indicator](https://tabby-bell-indicator.dariomarcelino.com). bell-indicator was the plugin I developed in parallel with tomux to close this gap.

To make the Claude Code experience efficient one needs screenshot paste support which **clip-image** handled fine but I was missing pasting and dropping files. So the [drop-n-paste](https://tabby-drop-n-paste.dariomarcelino.com) was created. drop-n-paste supports for both pasting and dropping screenshots and files.

With Tabby plus tomux, bell-indicator and drop-n-paste, working remotely on my dev server is frictionless to the point that, occasionally, I forget I'm working on two separate machines. Together they support persistent sessions, finding the tab that needs attention and moving an image or file into a remote session.