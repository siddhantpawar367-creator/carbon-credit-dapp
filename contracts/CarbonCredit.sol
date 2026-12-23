// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

contract CarbonCredit is ERC1155, AccessControl {
    bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");

    struct CreditBatch {
        string projectId;
        string methodology;
        string region;
        uint256 vintageYear;
        address verifier;
    }

    uint256 public nextBatchId = 1;
    mapping(uint256 => CreditBatch) public batches;

    // Retirement tracking
    mapping(uint256 => uint256) public totalRetired;                    // batchId => total tonnes retired
    mapping(address => mapping(uint256 => uint256)) public retiredBy;   // wallet => batchId => tonnes retired

    event CreditIssued(uint256 indexed batchId, address indexed to, uint256 amount);
    event CreditRetired(
        uint256 indexed batchId,
        address indexed retirer,
        uint256 amount,
        string reason,
        uint256 timestamp
    );

    constructor() ERC1155("") {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ISSUER_ROLE, msg.sender);
    }

    function mint(
        address to,
        string memory projectId,
        string memory methodology,
        string memory region,
        uint256 vintageYear,
        uint256 amount
    ) external onlyRole(ISSUER_ROLE) {
        require(amount > 0, "Amount must be greater than 0");

        uint256 batchId = nextBatchId;
        nextBatchId++;

        batches[batchId] = CreditBatch(projectId, methodology, region, vintageYear, msg.sender);

        _mint(to, batchId, amount, "");
        emit CreditIssued(batchId, to, amount);
    }

    // Permanently use up credits to offset emissions
    function retire(
        uint256 batchId,
        uint256 amount,
        string memory reason
    ) external {
        require(batches[batchId].verifier != address(0), "Batch does not exist");
        require(amount > 0, "Amount must be greater than 0");

        _burn(msg.sender, batchId, amount); // fails automatically if you don't own enough

        totalRetired[batchId] += amount;
        retiredBy[msg.sender][batchId] += amount;

        emit CreditRetired(batchId, msg.sender, amount, reason, block.timestamp);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC1155, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}