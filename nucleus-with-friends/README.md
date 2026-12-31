# Nucleus With Friends

Sets up a Windows PC to play [Nucleus Co-op](https://nucleus-coop.github.io/)
games with friends on another network.

It installs:

- **Nucleus Co-op** in `C:\NucleusCo-op`, with a different Steam ID for each
  player. Microsoft Defender wrongly flags Nucleus, so it's told not to scan
  that folder.
- **Microsoft Visual C++**, if it's missing.
- **ZeroTier**, a VPN that lets games connect as if everyone were on the same
  network. It's only on while you play online.

One person owns the VPN and invites everyone else. If that's you, start with
[Owning the VPN](#owning-the-vpn).

## Setup

1. Download this repo (**Code > Download ZIP**), unzip it, and open the
   `nucleus-with-friends` folder.
2. Right-click `setup.bat` and choose **Run as administrator**.
3. Paste the network ID that the VPN's owner sent you.
4. If Windows asks about the new network, choose **Public** or **No**. This
   keeps your shared files and devices private.
5. When setup is done, ask the owner to approve your PC.
6. Delete any older Nucleus shortcuts, since they don't turn the VPN on or off.

It's safe to run setup again. Anything that's already installed is left alone.

## Play

Open Nucleus from one of these Start menu shortcuts:

- **Nucleus Co-op (Online)** is for playing over the internet. It turns the VPN
  on, then off again when you close Nucleus.
- **Nucleus Co-op (Offline)** is for playing in the same place, on one PC or
  over LAN. It keeps the VPN off.

Games with their own servers don't need the VPN, but they usually work with it
on. If one won't connect, use Offline.

**If Windows Firewall asks about a game, click Allow**, and include public
networks if it gives you the choice. There can be one prompt per player, and
they can be hidden behind the game.

## If you can't connect

1. Check that everyone opened **Nucleus Co-op (Online)** and that the VPN's
   owner has approved every PC.
2. Check that Windows Firewall isn't blocking the game, which happens if you
   clicked Cancel on its prompt.
3. Check that nobody shares a Steam ID. In Nucleus, they're in **Settings >
   Players**.

If you can connect but it lags, ZeroTier may be relaying your traffic instead of
connecting your PCs directly. Its docs explain
[how to check and fix that](https://docs.zerotier.com/faq/relaying/).

## Old saves

This only matters if you used Nucleus before running setup and let it change
your Steam IDs. Most games aren't affected, but some name their save folders
after your Steam ID, so old saves won't show up under the new one. They haven't
been deleted.

Nucleus's default IDs are `76561199023125438` for player 1,
`76561199023125439` for player 2, and so on. Your new ones are in **Settings >
Players**.

### Copy them to your new ID

This makes copies for your new ID and leaves your old saves as they are.

1. Close the game and Nucleus.
2. Find where the game keeps its saves. It's usually a folder for the game
   somewhere in `AppData` or `C:\Users\<your name>\NucleusCoop`.
3. Look for a folder named after your old ID, which is a 17-digit number that
   starts with `7656`. Copy it and paste it next to the original.
4. Rename the copy to your new ID.

If the game doesn't load the copy, switch back to your old ID instead.

### Or switch back to your old ID

In **Settings > Players**, pick your old ID from the Steam ID dropdown. Only do
this when playing offline, and switch back before you play online.

## Owning the VPN

### Create the network

Only the owner needs a ZeroTier account.

1. Sign in at [central.zerotier.com](https://central.zerotier.com) and create an
   organization. It comes with a network.
2. Open the network and make sure it's **private**, so that nobody can join
   without your approval.
3. Copy the 16-character network ID from the top of the page.
4. Run setup on your own PC with that ID, then approve it.

### Invite a friend

1. Have them run [setup](#setup) too, and send them the ZeroTier network ID.
2. When they're done, approve their PC in ZeroTier.
